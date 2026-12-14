/**
 * Open Practice Portal routes — public self-test (no account required)
 *
 * GET    /api/practice/info              — available subjects + question counts
 * POST   /api/practice/start             — start a practice attempt (full name + subject)
 * PATCH  /api/practice/answer            — save one answer
 * POST   /api/practice/submit            — grade + return full model answers
 * GET    /api/practice/result/:id        — reload a submitted practice result
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../middleware/db');

const JWT_SECRET = process.env.JWT_SECRET || 'arabic_quiz_secret_2026';
const PRACTICE_TOKEN_TTL = '6h';
const SUBJECT_PROGRAMS = {
  1: ['word', 'powerpoint', 'excel'],
  2: ['os_intro', 'file_system'],
};

// ── Helpers ─────────────────────────────────────────────
function getSettingValue(key) {
  const row = db.prepare('SELECT value FROM exam_settings WHERE key=?').get(key);
  return row ? row.value : null;
}

function isPracticeEnabled(examId) {
  const value = getSettingValue(`practice_enabled_${examId}`);
  return value === null || value === '1';
}

function getPracticeLimit(examId) {
  const value = Number(getSettingValue(`practice_limit_${examId}`) || 0);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function activeQuestionsForExam(examId) {
  const programs = SUBJECT_PROGRAMS[examId];
  if (!programs) return [];
  const placeholders = programs.map(() => '?').join(',');
  return db.prepare(
    `SELECT * FROM question_bank
     WHERE is_active=1 AND program IN (${placeholders})
     ORDER BY RANDOM()`
  ).all(...programs);
}

function toSnapshot(questions) {
  return questions.map(q => ({
    id: q.id,
    program: q.program,
    difficulty: q.difficulty,
    type: q.type,
    question_text: q.question_text,
    options: q.options ? JSON.parse(q.options) : null,
    image_path: q.image_path,
    points: q.points,
  }));
}

function gradeAnswer(question, studentAnswer) {
  const correct = JSON.parse(question.correct_answer);

  switch (question.type) {
    case 'mcq':
    case 'truefalse':
    case 'scenario':
      return studentAnswer === correct ? 1 : 0;

    case 'multi': {
      if (!Array.isArray(studentAnswer) || !Array.isArray(correct)) return 0;
      const sortedCorrect = [...correct].sort().join(',');
      const sortedStudent = [...studentAnswer].sort().join(',');
      return sortedCorrect === sortedStudent ? 1 : 0;
    }

    case 'short': {
      if (!studentAnswer) return 0;
      const normalized = String(studentAnswer).toLowerCase().trim();
      if (Array.isArray(correct)) {
        return correct.some(c => normalized.includes(String(c).toLowerCase())) ? 1 : 0;
      }
      return normalized.includes(String(correct).toLowerCase()) ? 1 : 0;
    }

    case 'order': {
      if (!Array.isArray(studentAnswer) || !Array.isArray(correct)) return 0;
      return studentAnswer.join(',') === correct.join(',') ? 1 : 0;
    }

    case 'match': {
      if (!studentAnswer || typeof studentAnswer !== 'object') return 0;
      const correctObj = typeof correct === 'string' ? JSON.parse(correct) : correct;
      return Object.entries(correctObj).every(([k, v]) => studentAnswer[k] === v) ? 1 : 0;
    }

    default:
      return 0;
  }
}

function verifyPracticeToken(req) {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) {
    const err = new Error('مطلوب بدء جلسة مراجعة صالحة');
    err.status = 401;
    throw err;
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.scope !== 'practice' || !payload.pid) {
      const err = new Error('جلسة المراجعة غير صالحة');
      err.status = 403;
      throw err;
    }
    return payload;
  } catch (e) {
    const err = new Error(e.status ? e.message : 'انتهت صلاحية جلسة المراجعة، يرجى البدء من جديد');
    err.status = e.status || 403;
    throw err;
  }
}

function gradeAttempt(attempt) {
  const questions = JSON.parse(attempt.questions_snapshot);
  const answers = JSON.parse(attempt.answers || '{}');

  const qIds = questions.map(q => q.id);
  const placeholders = qIds.map(() => '?').join(',');
  const fullQuestions = qIds.length
    ? db.prepare(`SELECT * FROM question_bank WHERE id IN (${placeholders})`).all(...qIds)
    : [];
  const qMap = new Map(fullQuestions.map(fq => [fq.id, fq]));

  let score = 0;
  let correctCount = 0;
  const graded = questions.map(q => {
    const fullQ = qMap.get(q.id);
    const studentAns = answers[q.id];
    const points = Number(q.points) || 1;
    const isCorrect = Boolean(fullQ && studentAns !== undefined && gradeAnswer(fullQ, studentAns) === 1);
    if (isCorrect) {
      score += points;
      correctCount += 1;
    }
    return {
      ...q,
      student_answer: studentAns === undefined ? null : studentAns,
      earned_points: isCorrect ? points : 0,
      is_correct: isCorrect,
      correct_answer: fullQ ? JSON.parse(fullQ.correct_answer) : null,
      explanation: fullQ ? fullQ.explanation : null,
    };
  });

  return {
    score,
    correct_count: correctCount,
    wrong_count: questions.length - correctCount,
    questions: graded,
  };
}

// ════════════════════════════════════════════════════════
// GET /api/practice/info — public availability of both subjects
// ════════════════════════════════════════════════════════
router.get('/info', (req, res) => {
  const exams = db.prepare('SELECT id, title, total_questions FROM exams WHERE is_active=1 ORDER BY id').all();
  const subjects = exams
    .filter(e => SUBJECT_PROGRAMS[e.id])
    .map(e => {
      const all = activeQuestionsForExam(e.id);
      return {
        exam_id: e.id,
        exam_title: e.title,
        enabled: isPracticeEnabled(e.id) && all.length > 0,
        question_count: all.length,
        limit: getPracticeLimit(e.id),
        programs: SUBJECT_PROGRAMS[e.id],
      };
    });

  res.json({
    subjects,
    enabled: subjects.some(s => s.enabled),
  });
});

// ════════════════════════════════════════════════════════
// POST /api/practice/start
// ════════════════════════════════════════════════════════
router.post('/start', (req, res) => {
  const fullName = String(req.body.full_name || '').trim().replace(/\s+/g, ' ');
  const examId = parseInt(req.body.exam_id, 10) || 1;

  if (fullName.length < 2) {
    return res.status(400).json({ error: 'يرجى إدخال الاسم الكامل (حرفان على الأقل)' });
  }
  if (fullName.length > 80) {
    return res.status(400).json({ error: 'الاسم طويل جداً، يرجى اختصاره' });
  }
  if (!SUBJECT_PROGRAMS[examId]) {
    return res.status(400).json({ error: 'القسم المختار غير صالح' });
  }

  const exam = db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').get(examId);
  if (!exam) return res.status(404).json({ error: 'هذا القسم غير متاح حالياً' });
  if (!isPracticeEnabled(examId)) {
    return res.status(403).json({ error: 'بوابة المراجعة لهذا القسم معطّلة حالياً' });
  }

  let questions = activeQuestionsForExam(examId);
  if (!questions.length) {
    return res.status(404).json({ error: 'لا توجد أسئلة متاحة لهذا القسم بعد' });
  }

  const limit = getPracticeLimit(examId);
  if (limit > 0) questions = questions.slice(0, limit);

  const snapshot = toSnapshot(questions);
  const totalPossible = snapshot.reduce((sum, q) => sum + (Number(q.points) || 1), 0);

  const result = db.prepare(
    `INSERT INTO practice_attempts (full_name, exam_id, questions_snapshot, answers, total_possible)
     VALUES (?, ?, ?, '{}', ?)`
  ).run(fullName, examId, JSON.stringify(snapshot), totalPossible);

  const attemptId = result.lastInsertRowid;
  const token = jwt.sign(
    { pid: attemptId, exam_id: examId, scope: 'practice' },
    JWT_SECRET,
    { expiresIn: PRACTICE_TOKEN_TTL }
  );

  res.json({
    token,
    attempt_id: attemptId,
    full_name: fullName,
    exam_id: examId,
    exam_title: exam.title,
    total_possible: totalPossible,
    questions: snapshot,
    answers: {},
  });
});

// ════════════════════════════════════════════════════════
// PATCH /api/practice/answer
// ════════════════════════════════════════════════════════
router.patch('/answer', (req, res) => {
  let payload;
  try {
    payload = verifyPracticeToken(req);
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message });
  }

  const { attempt_id, question_id, answer } = req.body || {};
  if (Number(attempt_id) !== Number(payload.pid)) {
    return res.status(403).json({ error: 'جلسة المراجعة غير صالحة' });
  }

  const attempt = db.prepare(
    "SELECT * FROM practice_attempts WHERE id=? AND status='in_progress'"
  ).get(payload.pid);
  if (!attempt) {
    return res.status(404).json({ error: 'لم يتم العثور على المحاولة أو تم تسليمها' });
  }

  const snapshot = JSON.parse(attempt.questions_snapshot);
  if (!snapshot.some(q => Number(q.id) === Number(question_id))) {
    return res.status(400).json({ error: 'السؤال لا ينتمي إلى هذه المحاولة' });
  }

  const answers = JSON.parse(attempt.answers || '{}');
  answers[question_id] = answer;
  db.prepare('UPDATE practice_attempts SET answers=? WHERE id=?').run(JSON.stringify(answers), attempt.id);

  res.json({ saved: true });
});

// ════════════════════════════════════════════════════════
// POST /api/practice/submit
// ════════════════════════════════════════════════════════
router.post('/submit', (req, res) => {
  let payload;
  try {
    payload = verifyPracticeToken(req);
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message });
  }

  const { attempt_id, answers: finalAnswers } = req.body || {};
  if (Number(attempt_id) !== Number(payload.pid)) {
    return res.status(403).json({ error: 'جلسة المراجعة غير صالحة' });
  }

  const attempt = db.prepare(
    "SELECT * FROM practice_attempts WHERE id=? AND status='in_progress'"
  ).get(payload.pid);
  if (!attempt) {
    return res.status(404).json({ error: 'المحاولة غير موجودة أو تم تسليمها مسبقاً' });
  }

  const savedAnswers = JSON.parse(attempt.answers || '{}');
  const mergedAnswers = (finalAnswers && typeof finalAnswers === 'object')
    ? { ...savedAnswers, ...finalAnswers }
    : savedAnswers;

  db.prepare('UPDATE practice_attempts SET answers=? WHERE id=?')
    .run(JSON.stringify(mergedAnswers), attempt.id);

  attempt.answers = JSON.stringify(mergedAnswers);
  const graded = gradeAttempt(attempt);
  const totalPossible = attempt.total_possible || graded.questions.reduce((s, q) => s + (Number(q.points) || 1), 0);

  db.prepare(
    "UPDATE practice_attempts SET status='submitted', submitted_at=datetime('now'), score=?, total_possible=? WHERE id=? AND status='in_progress'"
  ).run(graded.score, totalPossible, attempt.id);

  const exam = db.prepare('SELECT title FROM exams WHERE id=?').get(attempt.exam_id);
  res.json({
    attempt_id: attempt.id,
    full_name: attempt.full_name,
    exam_id: attempt.exam_id,
    exam_title: exam?.title || '',
    score: graded.score,
    total_possible: totalPossible,
    correct_count: graded.correct_count,
    wrong_count: graded.wrong_count,
    submitted_at: new Date().toISOString(),
    questions: graded.questions,
  });
});

// ════════════════════════════════════════════════════════
// GET /api/practice/result/:id
// ════════════════════════════════════════════════════════
router.get('/result/:id', (req, res) => {
  let payload;
  try {
    payload = verifyPracticeToken(req);
  } catch (e) {
    return res.status(e.status || 403).json({ error: e.message });
  }

  if (Number(req.params.id) !== Number(payload.pid)) {
    return res.status(403).json({ error: 'جلسة المراجعة غير صالحة' });
  }

  const attempt = db.prepare('SELECT * FROM practice_attempts WHERE id=?').get(payload.pid);
  if (!attempt) return res.status(404).json({ error: 'لم يتم العثور على النتيجة' });
  if (attempt.status === 'in_progress') {
    return res.status(400).json({ error: 'لم يتم تسليم المراجعة بعد' });
  }

  const graded = gradeAttempt(attempt);
  const exam = db.prepare('SELECT title FROM exams WHERE id=?').get(attempt.exam_id);
  res.json({
    attempt_id: attempt.id,
    full_name: attempt.full_name,
    exam_id: attempt.exam_id,
    exam_title: exam?.title || '',
    score: attempt.score,
    total_possible: attempt.total_possible,
    correct_count: graded.correct_count,
    wrong_count: graded.wrong_count,
    submitted_at: attempt.submitted_at,
    questions: graded.questions,
  });
});

module.exports = router;
