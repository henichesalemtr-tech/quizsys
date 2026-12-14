/**
 * Exam routes — start, answer, submit, results
 */

const express = require('express');
const router = express.Router();
const db = require('../middleware/db');
const { authenticate } = require('../middleware/auth');

// ── Helper: select random questions (excluding previously seen IDs when possible) ──
function selectQuestions(examId = 1, excludeIds = []) {
  const dist = examId === 2
    ? [
        { program: 'os_intro',    count: 10 },
        { program: 'file_system', count: 10 },
      ]
    : [
        { program: 'word',        count: 7 },
        { program: 'powerpoint',  count: 6 },
        { program: 'excel',       count: 7 },
      ];

  const excludeSet = new Set(excludeIds);
  let selected = [];

  for (const { program, count } of dist) {
    // Stratified by difficulty: easy≈30%, medium≈50%, hard≈20%
    const easyCnt  = Math.round(count * 0.3);
    const hardCnt  = Math.round(count * 0.2);
    const medCnt   = count - easyCnt - hardCnt;

    const pick = (difficulty, n) => {
      const all = db.prepare(
        `SELECT * FROM question_bank
         WHERE program=? AND difficulty=? AND is_active=1
         ORDER BY RANDOM()`
      ).all(program, difficulty);

      const unseen = all.filter(q => !excludeSet.has(q.id));
      const seen   = all.filter(q => excludeSet.has(q.id));
      return [...unseen, ...seen].slice(0, n);
    };

    selected.push(...pick('easy',   easyCnt));
    selected.push(...pick('medium', medCnt));
    selected.push(...pick('hard',   hardCnt));
  }

  // Shuffle final list
  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }

  return selected;
}

function getUserExamId(reqUser) {
  if (reqUser?.default_exam_id) return Number(reqUser.default_exam_id);
  const row = db.prepare('SELECT default_exam_id FROM users WHERE id=?').get(reqUser.id);
  return Number(row?.default_exam_id || 1);
}

function isRetryAllowedForUser(userId, exam) {
  const submitted = db.prepare(
    "SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')"
  ).get(userId, exam.id);
  if (submitted.cnt >= 2) return false;
  const globalRetry = db.prepare("SELECT value FROM exam_settings WHERE key='allow_retry_global'").get();
  return exam.allow_retry === 1 || (globalRetry && globalRetry.value === '1');
}

// ── Grade a single answer ──────────────────────────────
function gradeAnswer(question, studentAnswer) {
  const correct = JSON.parse(question.correct_answer);

  switch (question.type) {
    case 'mcq':
    case 'truefalse':
      return studentAnswer === correct ? 1 : 0;

    case 'multi': {
      if (!Array.isArray(studentAnswer) || !Array.isArray(correct)) return 0;
      const sortedCorrect = [...correct].sort().join(',');
      const sortedStudent = [...studentAnswer].sort().join(',');
      return sortedCorrect === sortedStudent ? 1 : 0;
    }

    case 'short': {
      if (!studentAnswer) return 0;
      const normalized = studentAnswer.toLowerCase().trim();
      if (Array.isArray(correct)) {
        return correct.some(c => normalized.includes(c.toLowerCase())) ? 1 : 0;
      }
      return normalized.includes(correct.toLowerCase()) ? 1 : 0;
    }

    case 'order': {
      if (!Array.isArray(studentAnswer) || !Array.isArray(correct)) return 0;
      return studentAnswer.join(',') === correct.join(',') ? 1 : 0;
    }

    case 'match': {
      if (!studentAnswer || typeof studentAnswer !== 'object') return 0;
      const correctObj = typeof correct === 'string' ? JSON.parse(correct) : correct;
      let allCorrect = true;
      for (const [k, v] of Object.entries(correctObj)) {
        if (studentAnswer[k] !== v) { allCorrect = false; break; }
      }
      return allCorrect ? 1 : 0;
    }

    case 'scenario':
      return studentAnswer === correct ? 1 : 0;

    default:
      return 0;
  }
}

// ════════════════════════════════════════════════════════
// GET /api/exam/public-info  — public landing page content
// ════════════════════════════════════════════════════════
router.get('/public-info', (req, res) => {
  const reqExamId = parseInt(req.query.exam_id || '1', 10) || 1;
  const exam = db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').get(reqExamId);
  if (!exam) return res.status(404).json({ error: 'الاختبار غير متاح حالياً' });
  const maint = db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").get();

  res.json({
    id: exam.id,
    title: exam.title,
    instructions: exam.instructions,
    total_questions: exam.total_questions,
    total_points: exam.total_points,
    time_limit_minutes: exam.time_limit_minutes,
    violation_timeout_seconds: exam.violation_timeout_seconds,
    allow_retry: exam.allow_retry === 1,
    maintenance: maint && maint.value === '1',
  });
});

// ════════════════════════════════════════════════════════
// GET /api/exam/check  — check student status WITHOUT creating an attempt
// ════════════════════════════════════════════════════════
router.get('/check', authenticate, (req, res) => {
  if (req.user.role === 'admin') return res.json({ status: 'admin' });

  const examId = getUserExamId(req.user);
  const exam = db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').get(examId);
  if (!exam) return res.json({ status: 'unavailable' });

  const maint = db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").get();
  if (maint && maint.value === '1') return res.json({ status: 'maintenance' });

  // Check in-progress
  const inProgress = db.prepare(
    "SELECT id FROM attempts WHERE user_id=? AND exam_id=? AND status='in_progress'"
  ).get(req.user.id, examId);
  if (inProgress) return res.json({ status: 'in_progress', attempt_id: inProgress.id, exam_id: examId });

  // Check already submitted
  const submitted = db.prepare(
    "SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')"
  ).get(req.user.id, examId);

  if (submitted.cnt > 0) {
    const canRetry = isRetryAllowedForUser(req.user.id, exam);
    return res.json({ status: 'submitted', attempt_count: submitted.cnt, can_retry: canRetry, exam_id: examId });
  }

  return res.json({ status: 'ready', exam_id: examId });
});

// ════════════════════════════════════════════════════════
// GET /api/exam/info
// ════════════════════════════════════════════════════════
router.get('/info', authenticate, (req, res) => {
  const examId = req.user.role === 'admin' ? 1 : getUserExamId(req.user);
  const exam = db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').get(examId);
  if (!exam) return res.status(404).json({ error: 'الاختبار غير متاح حالياً' });

  // Check maintenance
  const maint = db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").get();
  if (maint && maint.value === '1') {
    return res.status(503).json({ error: 'الاختبار في وضع الصيانة حالياً، يرجى المحاولة لاحقاً' });
  }

  res.json({
    id: exam.id,
    title: exam.title,
    instructions: exam.instructions,
    total_questions: exam.total_questions,
    total_points: exam.total_points,
    time_limit_minutes: exam.time_limit_minutes,
    violation_timeout_seconds: exam.violation_timeout_seconds,
    allow_retry: exam.allow_retry,
  });
});

// ════════════════════════════════════════════════════════
// POST /api/exam/start
// ════════════════════════════════════════════════════════
router.post('/start', authenticate, (req, res) => {
  if (req.user.role === 'admin') {
    return res.status(403).json({ error: 'المشرفون لا يمكنهم إجراء الاختبار' });
  }

  const startTx = db.transaction(() => {
    const examId = getUserExamId(req.user);
    const exam = db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').get(examId);
    if (!exam) return { status: 404, error: 'الاختبار غير متاح' };

    // Check existing in-progress attempt
    const existing = db.prepare(
      "SELECT * FROM attempts WHERE user_id=? AND exam_id=? AND status='in_progress'"
    ).get(req.user.id, examId);

    if (existing) {
      const questions = JSON.parse(existing.questions_snapshot);
      const answers = JSON.parse(existing.answers || '{}');
      const violatedRows = db.prepare(
        'SELECT DISTINCT question_id FROM violations WHERE attempt_id=? AND penalized=1 AND question_id IS NOT NULL'
      ).all(existing.id);
      const violated_questions = violatedRows.map(r => r.question_id);
      return { status: 200, data: { attempt_id: existing.id, exam_id: examId, questions, answers, violated_questions, resumed: true } };
    }

    const submitted = db.prepare(
      "SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')"
    ).get(req.user.id, examId);

    if (submitted.cnt > 0 && !isRetryAllowedForUser(req.user.id, exam)) {
      return { status: 403, error: 'لقد استنفدت المحاولات المتاحة للاختبار.' };
    }

    const prevAttempts = db.prepare(
      "SELECT questions_snapshot FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')"
    ).all(req.user.id, examId);
    const excludeIds = [];
    for (const a of prevAttempts) {
      try {
        JSON.parse(a.questions_snapshot).forEach(q => excludeIds.push(q.id));
      } catch {}
    }

    const questions = selectQuestions(examId, excludeIds);
    const snapshot = questions.map(q => ({
      id: q.id,
      program: q.program,
      difficulty: q.difficulty,
      type: q.type,
      question_text: q.question_text,
      options: q.options ? JSON.parse(q.options) : null,
      image_path: q.image_path,
      points: q.points,
    }));

    const attemptNum = submitted.cnt + 1;
    const result = db.prepare(
      `INSERT INTO attempts (user_id, exam_id, attempt_number, questions_snapshot, answers)
       VALUES (?, ?, ?, ?, '{}')`
    ).run(req.user.id, examId, attemptNum, JSON.stringify(snapshot));

    return { status: 200, data: { attempt_id: result.lastInsertRowid, exam_id: examId, questions: snapshot, answers: {}, violated_questions: [], resumed: false } };
  });

  const outcome = startTx();
  if (outcome.status !== 200) return res.status(outcome.status).json({ error: outcome.error });
  res.json(outcome.data);
});

// ════════════════════════════════════════════════════════
// PATCH /api/exam/answer
// Save answer for a specific question (atomic transaction)
// ════════════════════════════════════════════════════════
router.patch('/answer', authenticate, (req, res) => {
  const { attempt_id, question_id, answer } = req.body;

  const saveTx = db.transaction(() => {
    const attempt = db.prepare(
      "SELECT * FROM attempts WHERE id=? AND user_id=? AND status='in_progress'"
    ).get(attempt_id, req.user.id);

    if (!attempt) return { status: 404, error: 'لم يتم العثور على المحاولة أو تم إنهاؤها' };

    const isViolated = db.prepare(
      'SELECT id FROM violations WHERE attempt_id=? AND question_id=? AND penalized=1 LIMIT 1'
    ).get(attempt_id, question_id);
    if (isViolated) {
      return { status: 403, error: 'تم إلغاء هذا السؤال بسبب مخالفة المراقبة' };
    }

    const answers = JSON.parse(attempt.answers || '{}');
    answers[question_id] = answer;
    db.prepare('UPDATE attempts SET answers=? WHERE id=?').run(JSON.stringify(answers), attempt_id);
    return { status: 200 };
  });

  const outcome = saveTx();
  if (outcome.status !== 200) return res.status(outcome.status).json({ error: outcome.error });
  res.json({ saved: true });
});

// ════════════════════════════════════════════════════════
// POST /api/exam/submit
// ════════════════════════════════════════════════════════
router.post('/submit', authenticate, (req, res) => {
  const { attempt_id, answers: finalAnswersPayload } = req.body;

  const submitTx = db.transaction(() => {
    const attempt = db.prepare(
      "SELECT * FROM attempts WHERE id=? AND user_id=? AND status='in_progress'"
    ).get(attempt_id, req.user.id);

    if (!attempt) return { status: 404, error: 'المحاولة غير موجودة أو تم تسليمها مسبقاً' };

    const questions = JSON.parse(attempt.questions_snapshot);
    const savedAnswers = JSON.parse(attempt.answers || '{}');
    const answers = (finalAnswersPayload && typeof finalAnswersPayload === 'object')
      ? { ...savedAnswers, ...finalAnswersPayload }
      : savedAnswers;

    const violatedRows = db.prepare(
      'SELECT DISTINCT question_id FROM violations WHERE attempt_id=? AND penalized=1 AND question_id IS NOT NULL'
    ).all(attempt_id);
    const violatedSet = new Set(violatedRows.map(r => r.question_id));

    // Fetch all 20 question_bank rows in a single query
    const qIds = questions.map(q => q.id);
    const placeholders = qIds.map(() => '?').join(',');
    const fullQuestions = qIds.length
      ? db.prepare(`SELECT * FROM question_bank WHERE id IN (${placeholders})`).all(...qIds)
      : [];
    const qMap = new Map(fullQuestions.map(fq => [fq.id, fq]));

    let score = 0;
    const gradedQuestions = [];
    for (const q of questions) {
      const fullQ = qMap.get(q.id);
      const isViolated = violatedSet.has(q.id);
      if (isViolated) delete answers[q.id];
      const studentAns = answers[q.id];
      const earned = (!isViolated && fullQ && studentAns !== undefined) ? gradeAnswer(fullQ, studentAns) : 0;
      score += earned;
      gradedQuestions.push({
        ...q,
        student_answer: isViolated ? null : studentAns,
        earned_points: earned,
        is_correct: earned === q.points,
        violated: isViolated,
        correct_answer: fullQ ? JSON.parse(fullQ.correct_answer) : null,
        explanation: fullQ ? fullQ.explanation : null,
      });
    }

    const violations = attempt.violations || 0;
    const exam = db.prepare('SELECT * FROM exams WHERE id=1').get();
    const penalty = violations;
    const finalScore = Math.max(0, score);

    const upd = db.prepare(`
      UPDATE attempts
      SET status='submitted', submitted_at=datetime('now'), answers=?, score=?, graded_at=datetime('now')
      WHERE id=? AND status='in_progress'
    `).run(JSON.stringify(answers), finalScore, attempt_id);

    if (upd.changes === 0) {
      return { status: 409, error: 'تم تسليم المحاولة مسبقاً' };
    }

    const answersVisible = db.prepare("SELECT value FROM exam_settings WHERE key='answers_visible'").get();
    const showAnswers = answersVisible && answersVisible.value === '1';
    const canRetry = isRetryAllowedForUser(req.user.id, exam);

    return {
      status: 200,
      data: {
        score: finalScore,
        total_possible: attempt.total_possible,
        correct_count: score,
        wrong_count: questions.length - score,
        violations,
        penalty,
        status: 'submitted',
        can_retry: canRetry,
        questions: showAnswers ? gradedQuestions : gradedQuestions.map(gq => ({
          ...gq,
          correct_answer: undefined,
          explanation: undefined,
        })),
      }
    };
  });

  const outcome = submitTx();
  if (outcome.status !== 200) return res.status(outcome.status).json({ error: outcome.error });
  res.json(outcome.data);
});

// ════════════════════════════════════════════════════════
// GET /api/exam/result/:attempt_id
// ════════════════════════════════════════════════════════
router.get('/result/:attempt_id', authenticate, (req, res) => {
  const attempt = db.prepare(
    "SELECT * FROM attempts WHERE id=? AND user_id=?"
  ).get(req.params.attempt_id, req.user.id);

  if (!attempt) return res.status(404).json({ error: 'لم يتم العثور على النتيجة' });
  if (attempt.status === 'in_progress') return res.status(400).json({ error: 'لم يتم تسليم الاختبار بعد' });

  const violationsList = db.prepare('SELECT * FROM violations WHERE attempt_id=?').all(attempt.id);

  // Check answers visibility
  const answersVisible = db.prepare("SELECT value FROM exam_settings WHERE key='answers_visible'").get();
  const showAnswers = answersVisible && answersVisible.value === '1';

  const questions = JSON.parse(attempt.questions_snapshot);
  const answers   = JSON.parse(attempt.answers || '{}');

  let enriched = questions.map(q => {
    const fullQ = db.prepare('SELECT * FROM question_bank WHERE id=?').get(q.id);
    const studentAns = answers[q.id];
    const earned = studentAns !== undefined ? gradeAnswer(fullQ, studentAns) : 0;
    return {
      ...q,
      student_answer: studentAns,
      earned_points: earned,
      is_correct: earned === q.points,
      ...(showAnswers ? {
        correct_answer: JSON.parse(fullQ.correct_answer),
        explanation: fullQ.explanation,
      } : {}),
    };
  });

  res.json({
    attempt_id: attempt.id,
    score: attempt.score,
    total_possible: attempt.total_possible,
    violations: attempt.violations,
    status: attempt.status,
    started_at: attempt.started_at,
    submitted_at: attempt.submitted_at,
    questions: enriched,
    violations_detail: violationsList,
  });
});

// ════════════════════════════════════════════════════════
// GET /api/exam/my-attempts
// ════════════════════════════════════════════════════════
router.get('/my-attempts', authenticate, (req, res) => {
  const attempts = db.prepare(
    "SELECT id, attempt_number, score, total_possible, violations, status, started_at, submitted_at FROM attempts WHERE user_id=? ORDER BY started_at DESC"
  ).all(req.user.id);
  res.json(attempts);
});

module.exports = router;
