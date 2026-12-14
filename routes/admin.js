/**
 * Admin routes — full dashboard management
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../middleware/db');
const { requireAdmin } = require('../middleware/auth');

// All admin routes require admin role
router.use(requireAdmin);

// ════════════════════════════════════════════════════════
// QUESTION VALIDATION (JSON import)
// ════════════════════════════════════════════════════════
const VALID_PROGRAMS = ['word', 'powerpoint', 'excel', 'os_intro', 'file_system'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const VALID_TYPES = ['mcq', 'multi', 'truefalse', 'short', 'order', 'match', 'scenario'];

function normalizeOptionsList(raw, typeName) {
  if (!Array.isArray(raw) || raw.length < 2) {
    throw new Error('الخيارات (options) يجب أن تكون مصفوفة تحتوي على خيارين على الأقل');
  }
  const seen = new Set();
  return raw.map((opt, idx) => {
    if (!opt || typeof opt !== 'object') {
      throw new Error(`الخيار رقم ${idx + 1} غير صالح`);
    }
    const id = String(opt.id ?? '').trim();
    const text = String(opt.text ?? '').trim();
    if (!id || !text) throw new Error(`الخيار رقم ${idx + 1} يجب أن يحتوي على id و text`);
    if (seen.has(id)) throw new Error(`معرّف الخيار "${id}" مكرر`);
    seen.add(id);
    return { id, text };
  });
}

function normalizeQuestion(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('السؤال يجب أن يكون كائن JSON');
  }

  const program = String(raw.program || '').trim();
  if (!VALID_PROGRAMS.includes(program)) {
    throw new Error(`قيمة program غير صالحة. المسموح: ${VALID_PROGRAMS.join(', ')}`);
  }

  const difficulty = String(raw.difficulty || 'medium').trim();
  if (!VALID_DIFFICULTIES.includes(difficulty)) {
    throw new Error(`قيمة difficulty غير صالحة. المسموح: ${VALID_DIFFICULTIES.join(', ')}`);
  }

  const type = String(raw.type || '').trim();
  if (!VALID_TYPES.includes(type)) {
    throw new Error(`قيمة type غير صالحة. المسموح: ${VALID_TYPES.join(', ')}`);
  }

  const questionText = String(raw.question_text || '').trim();
  if (!questionText) throw new Error('question_text مطلوب');

  let options = raw.options ?? null;
  if (type === 'truefalse' && (!options || (Array.isArray(options) && !options.length))) {
    options = [{ id: 'true', text: 'صحيح' }, { id: 'false', text: 'خطأ' }];
  }

  if (type === 'match') {
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new Error('سؤال المطابقة يتطلب options بصيغة { items: [...], matches: [...] }');
    }
    const left = options.items ?? options.left;
    const right = options.matches ?? options.right;
    options = {
      items: normalizeOptionsList(left, 'items'),
      matches: normalizeOptionsList(right, 'matches'),
    };
  } else if (type !== 'short') {
    options = normalizeOptionsList(options, 'options');
  } else {
    options = null;
  }

  if (raw.correct_answer === undefined || raw.correct_answer === null || raw.correct_answer === '') {
    throw new Error('correct_answer مطلوب');
  }

  let correct = raw.correct_answer;
  if (type === 'truefalse') {
    if (correct === true || correct === 'true') correct = 'true';
    else if (correct === false || correct === 'false') correct = 'false';
  } else if (['mcq', 'scenario'].includes(type)) {
    correct = String(correct);
  }

  const optionIds = new Set((options || []).map(o => o.id));
  if (['mcq', 'scenario', 'truefalse'].includes(type)) {
    if (typeof correct !== 'string' || !optionIds.has(correct)) {
      throw new Error('correct_answer يجب أن يطابق أحد معرّفات الخيارات');
    }
  } else if (['multi', 'order'].includes(type)) {
    if (!Array.isArray(correct) || !correct.length) {
      throw new Error('correct_answer يجب أن يكون مصفوفة معرّفات');
    }
    const normalized = correct.map(String);
    if (normalized.some(id => !optionIds.has(id))) {
      throw new Error('correct_answer يحتوي على معرّف خيار غير موجود');
    }
    if (new Set(normalized).size !== normalized.length) {
      throw new Error('correct_answer يحتوي على معرّفات مكررة');
    }
    if (type === 'order' && normalized.length !== optionIds.size) {
      throw new Error('ترتيب صحيح (order) يجب أن يشمل جميع الخيارات');
    }
    correct = normalized;
  } else if (type === 'match') {
    if (!correct || typeof correct !== 'object' || Array.isArray(correct)) {
      throw new Error('correct_answer لسؤال المطابقة يجب أن يكون كائن { itemId: matchId }');
    }
    const itemIds = new Set(options.items.map(o => o.id));
    const matchIds = new Set(options.matches.map(o => o.id));
    for (const [k, v] of Object.entries(correct)) {
      if (!itemIds.has(k)) throw new Error(`correct_answer يحتوي على عنصر غير موجود: ${k}`);
      if (!matchIds.has(String(v))) throw new Error(`correct_answer يحتوي على مطابقة غير موجودة: ${v}`);
    }
    correct = Object.fromEntries(Object.entries(correct).map(([k, v]) => [k, String(v)]));
  } else if (type === 'short') {
    if (Array.isArray(correct)) {
      correct = correct.map(c => String(c).trim()).filter(Boolean);
      if (!correct.length) throw new Error('correct_answer مطلوب');
    } else {
      correct = String(correct).trim();
      if (!correct) throw new Error('correct_answer مطلوب');
    }
  }

  let points = Number(raw.points ?? 1);
  if (!Number.isFinite(points) || points < 1) points = 1;
  points = Math.min(50, Math.round(points));

  return {
    program,
    difficulty,
    type,
    question_text: questionText,
    options: options ? JSON.stringify(options) : null,
    correct_answer: JSON.stringify(correct),
    explanation: raw.explanation ? String(raw.explanation).trim() : null,
    image_path: raw.image_path ? String(raw.image_path).trim() : null,
    points,
    is_active: raw.is_active === false || raw.is_active === 0 ? 0 : 1,
  };
}

function activePracticeCount(examId) {
  const programs = examId === 2 ? ['os_intro', 'file_system'] : ['word', 'powerpoint', 'excel'];
  const placeholders = programs.map(() => '?').join(',');
  return db.prepare(
    `SELECT COUNT(*) as cnt FROM question_bank WHERE is_active=1 AND program IN (${placeholders})`
  ).get(...programs).cnt;
}

function gradeQuestionAnswer(question, studentAnswer) {
  if (studentAnswer === undefined || studentAnswer === null) return false;
  const correct = JSON.parse(question.correct_answer);
  switch (question.type) {
    case 'mcq':
    case 'truefalse':
    case 'scenario':
      return studentAnswer === correct;
    case 'multi':
      return Array.isArray(studentAnswer) && Array.isArray(correct)
        && [...correct].sort().join(',') === [...studentAnswer].sort().join(',');
    case 'short': {
      const norm = String(studentAnswer).toLowerCase().trim();
      if (!norm) return false;
      return Array.isArray(correct)
        ? correct.some(c => norm.includes(String(c).toLowerCase()))
        : norm.includes(String(correct).toLowerCase());
    }
    case 'order':
      return Array.isArray(studentAnswer) && Array.isArray(correct)
        && studentAnswer.join(',') === correct.join(',');
    case 'match':
      return typeof studentAnswer === 'object'
        && Object.entries(correct).every(([k, v]) => studentAnswer[k] === v);
    default:
      return false;
  }
}

// ════════════════════════════════════════════════════════
// DASHBOARD STATS
// ════════════════════════════════════════════════════════
router.get('/stats', (req, res) => {
  const totalStudents = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role='student'").get().cnt;
  const totalAttempts = db.prepare("SELECT COUNT(*) as cnt FROM attempts").get().cnt;
  const submitted = db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE status IN ('submitted','graded')").get().cnt;
  const inProgress = db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE status='in_progress'").get().cnt;
  const avgScore = db.prepare("SELECT ROUND(AVG(score),2) as avg FROM attempts WHERE status IN ('submitted','graded')").get().avg;
  const totalViolations = db.prepare("SELECT SUM(violations) as total FROM attempts").get().total;
  const questionsCount = db.prepare("SELECT COUNT(*) as cnt FROM question_bank WHERE is_active=1").get().cnt;

  // Score distribution
  const distribution = db.prepare(`
    SELECT
      CASE
        WHEN score >= 18 THEN 'ممتاز (18-20)'
        WHEN score >= 15 THEN 'جيد جداً (15-17)'
        WHEN score >= 12 THEN 'جيد (12-14)'
        WHEN score >= 10 THEN 'مقبول (10-11)'
        ELSE 'ضعيف (أقل من 10)'
      END as grade_label,
      COUNT(*) as count
    FROM attempts WHERE status IN ('submitted','graded')
    GROUP BY grade_label
  `).all();

  res.json({
    totalStudents, totalAttempts, submitted, inProgress,
    avgScore: avgScore || 0, totalViolations: totalViolations || 0,
    questionsCount, distribution
  });
});

// ════════════════════════════════════════════════════════
// STUDENTS
// ════════════════════════════════════════════════════════
router.get('/students', (req, res) => {
  const students = db.prepare(`
    SELECT u.id, u.username, u.full_name, u.role, u.created_at, u.is_active,
           COUNT(a.id) as attempt_count,
           MAX(a.score) as best_score
    FROM users u
    LEFT JOIN attempts a ON a.user_id = u.id
    WHERE u.role = 'student'
    GROUP BY u.id
    ORDER BY u.full_name
  `).all();
  res.json(students);
});

router.post('/students', (req, res) => {
  const { username, password, full_name } = req.body;
  if (!username || !password || !full_name) {
    return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
  }
  const hash = bcrypt.hashSync(password, 10);
  try {
    const r = db.prepare(
      "INSERT INTO users (username, password_hash, full_name, role) VALUES (?,?,?,'student')"
    ).run(username.trim(), hash, full_name.trim());
    res.json({ id: r.lastInsertRowid, message: 'تم إنشاء حساب الطالب بنجاح' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'اسم المستخدم مستخدم بالفعل' });
    throw e;
  }
});

router.patch('/students/:id', (req, res) => {
  const { full_name, is_active, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'الطالب غير موجود' });

  if (full_name) db.prepare('UPDATE users SET full_name=? WHERE id=?').run(full_name, req.params.id);
  if (is_active !== undefined) db.prepare('UPDATE users SET is_active=? WHERE id=?').run(is_active ? 1 : 0, req.params.id);
  if (password) {
    const hash = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hash, req.params.id);
  }
  res.json({ message: 'تم تحديث بيانات الطالب' });
});

function deleteStudentsByIds(ids) {
  const cleanIds = ids.map(Number).filter(id => Number.isInteger(id) && id > 0);
  if (!cleanIds.length) return 0;

  const delViolations = db.prepare('DELETE FROM violations WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=?)');
  const delAttempts   = db.prepare('DELETE FROM attempts WHERE user_id=?');
  const getStudent    = db.prepare("SELECT username FROM users WHERE id=? AND role='student'");
  const delInvite     = db.prepare('DELETE FROM student_invites WHERE username=?');
  const delUser       = db.prepare("DELETE FROM users WHERE id=? AND role='student'");

  const tx = db.transaction((list) => {
    let deleted = 0;
    for (const id of list) {
      const stu = getStudent.get(id);
      if (!stu) continue;
      delViolations.run(id);
      delAttempts.run(id);
      delInvite.run(stu.username);
      deleted += delUser.run(id).changes;
    }
    return deleted;
  });

  return tx(cleanIds);
}

router.delete('/students/:id', (req, res) => {
  const count = deleteStudentsByIds([req.params.id]);
  if (!count) return res.status(404).json({ error: 'الطالب غير موجود' });
  res.json({ message: 'تم حذف الطالب بنجاح' });
});

router.post('/students/bulk-delete', (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) {
    return res.status(400).json({ error: 'يرجى تحديد طالب واحد على الأقل للحذف' });
  }
  const deleted = deleteStudentsByIds(ids);
  res.json({ deleted, message: `تم حذف ${deleted} طالب بنجاح` });
});

// ════════════════════════════════════════════════════════
// ATTEMPTS / RESULTS
// ════════════════════════════════════════════════════════
router.get('/attempts', (req, res) => {
  const attempts = db.prepare(`
    SELECT a.*, u.full_name, u.username,
           (SELECT COUNT(*) FROM violations v WHERE v.attempt_id=a.id AND v.penalized=1) as penalized_violations
    FROM attempts a
    JOIN users u ON u.id = a.user_id
    ORDER BY a.started_at DESC
    LIMIT 200
  `).all();
  res.json(attempts);
});

router.get('/attempts/:id', (req, res) => {
  const attempt = db.prepare(`
    SELECT a.*, u.full_name, u.username
    FROM attempts a JOIN users u ON u.id = a.user_id
    WHERE a.id=?
  `).get(req.params.id);

  if (!attempt) return res.status(404).json({ error: 'المحاولة غير موجودة' });

  const violations = db.prepare('SELECT * FROM violations WHERE attempt_id=?').all(req.params.id);
  const questions  = JSON.parse(attempt.questions_snapshot);
  const answers    = JSON.parse(attempt.answers || '{}');

  const enriched = questions.map(q => {
    const fullQ = db.prepare('SELECT * FROM question_bank WHERE id=?').get(q.id);
    const studentAns = answers[q.id];
    return {
      ...q,
      student_answer: studentAns,
      correct_answer: fullQ ? JSON.parse(fullQ.correct_answer) : null,
      explanation: fullQ ? fullQ.explanation : null,
    };
  });

  res.json({ ...attempt, questions: enriched, violations });
});

// ════════════════════════════════════════════════════════
// QUESTION BANK
// ════════════════════════════════════════════════════════
router.get('/questions', (req, res) => {
  const { program, difficulty, type } = req.query;
  let query = 'SELECT * FROM question_bank WHERE 1=1';
  const params = [];
  if (program)    { query += ' AND program=?';    params.push(program); }
  if (difficulty) { query += ' AND difficulty=?'; params.push(difficulty); }
  if (type)       { query += ' AND type=?';       params.push(type); }
  query += ' ORDER BY program, difficulty, id';
  res.json(db.prepare(query).all(...params));
});

router.post('/questions', (req, res) => {
  const { program, difficulty, type, question_text, options, correct_answer, explanation, points } = req.body;
  const r = db.prepare(`
    INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points)
    VALUES (?,?,?,?,?,?,?,?)
  `).run(program, difficulty, type, question_text,
    options ? JSON.stringify(options) : null,
    JSON.stringify(correct_answer),
    explanation || null,
    points || 1
  );
  res.json({ id: r.lastInsertRowid, message: 'تمت إضافة السؤال بنجاح' });
});

router.patch('/questions/:id', (req, res) => {
  const { question_text, options, correct_answer, explanation, is_active } = req.body;
  const q = db.prepare('SELECT * FROM question_bank WHERE id=?').get(req.params.id);
  if (!q) return res.status(404).json({ error: 'السؤال غير موجود' });

  if (question_text) db.prepare('UPDATE question_bank SET question_text=? WHERE id=?').run(question_text, req.params.id);
  if (options)       db.prepare('UPDATE question_bank SET options=? WHERE id=?').run(JSON.stringify(options), req.params.id);
  if (correct_answer) db.prepare('UPDATE question_bank SET correct_answer=? WHERE id=?').run(JSON.stringify(correct_answer), req.params.id);
  if (explanation)   db.prepare('UPDATE question_bank SET explanation=? WHERE id=?').run(explanation, req.params.id);
  if (is_active !== undefined) db.prepare('UPDATE question_bank SET is_active=? WHERE id=?').run(is_active ? 1 : 0, req.params.id);

  res.json({ message: 'تم تحديث السؤال' });
});

router.delete('/questions/:id', (req, res) => {
  db.prepare('UPDATE question_bank SET is_active=0 WHERE id=?').run(req.params.id);
  res.json({ message: 'تم حذف السؤال' });
});

// ════════════════════════════════════════════════════════
// IMPORT QUESTIONS FROM JSON
// POST /api/admin/questions/import  { questions: [...] }
// ════════════════════════════════════════════════════════
router.post('/questions/import', (req, res) => {
  const payload = Array.isArray(req.body) ? req.body : req.body?.questions;
  if (!Array.isArray(payload) || !payload.length) {
    return res.status(400).json({ error: 'يرجى إرسال مصفوفة أسئلة في الحقل questions' });
  }
  if (payload.length > 500) {
    return res.status(400).json({ error: 'الحد الأقصى للاستيراد في المرة الواحدة هو 500 سؤال' });
  }

  const valid = [];
  const errors = [];

  payload.forEach((raw, index) => {
    try {
      valid.push(normalizeQuestion(raw));
    } catch (e) {
      errors.push({ index: index + 1, error: e.message });
    }
  });

  let imported = 0;
  if (valid.length) {
    const insert = db.prepare(`
      INSERT INTO question_bank
        (program, difficulty, type, question_text, options, correct_answer, explanation, image_path, points, is_active)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `);
    const tx = db.transaction((list) => {
      for (const q of list) {
        insert.run(q.program, q.difficulty, q.type, q.question_text, q.options,
          q.correct_answer, q.explanation, q.image_path, q.points, q.is_active);
      }
    });
    tx(valid);
    imported = valid.length;
  }

  res.json({
    imported,
    skipped: errors.length,
    total: payload.length,
    errors: errors.slice(0, 50),
    message: `تم استيراد ${imported} سؤالاً${errors.length ? ` وتخطي ${errors.length}` : ''}`,
  });
});

// ════════════════════════════════════════════════════════
// OPEN PRACTICE PORTAL — admin management
// ════════════════════════════════════════════════════════
router.get('/practice/settings', (req, res) => {
  const rows = db.prepare("SELECT key, value FROM exam_settings WHERE key LIKE 'practice_%'").all();
  const settings = {};
  for (const row of rows) settings[row.key] = row.value;

  res.json({
    settings,
    subjects: [
      {
        exam_id: 1,
        title: 'المكتبيات — Microsoft Office',
        enabled: settings.practice_enabled_1 !== '0',
        limit: Number(settings.practice_limit_1 || 0) || 0,
        question_count: activePracticeCount(1),
      },
      {
        exam_id: 2,
        title: 'أنظمة التشغيل ونظام الملفات',
        enabled: settings.practice_enabled_2 !== '0',
        limit: Number(settings.practice_limit_2 || 0) || 0,
        question_count: activePracticeCount(2),
      },
    ],
  });
});

router.patch('/practice/settings', (req, res) => {
  const { enabled, limit } = req.body || {};
  const setSetting = db.prepare(
    "INSERT OR REPLACE INTO exam_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))"
  );

  for (const examId of [1, 2]) {
    if (enabled && typeof enabled === 'object' && enabled[examId] !== undefined) {
      setSetting.run(`practice_enabled_${examId}`, enabled[examId] ? '1' : '0');
    }
    if (limit && typeof limit === 'object' && limit[examId] !== undefined) {
      const n = Number(limit[examId]);
      setSetting.run(`practice_limit_${examId}`, String(Number.isFinite(n) && n > 0 ? Math.floor(n) : 0));
    }
  }

  res.json({ message: 'تم حفظ إعدادات بوابة المراجعة' });
});

router.get('/practice/attempts', (req, res) => {
  const { exam_id } = req.query;
  let query = `
    SELECT p.*, e.title as exam_title
    FROM practice_attempts p
    LEFT JOIN exams e ON e.id = p.exam_id
    WHERE 1=1
  `;
  const params = [];
  if (exam_id) { query += ' AND p.exam_id=?'; params.push(parseInt(exam_id, 10) || 1); }
  query += ' ORDER BY p.started_at DESC LIMIT 500';
  res.json(db.prepare(query).all(...params));
});

router.get('/practice/attempts/:id', (req, res) => {
  const attempt = db.prepare(`
    SELECT p.*, e.title as exam_title
    FROM practice_attempts p
    LEFT JOIN exams e ON e.id = p.exam_id
    WHERE p.id=?
  `).get(req.params.id);
  if (!attempt) return res.status(404).json({ error: 'محاولة المراجعة غير موجودة' });

  const questions = JSON.parse(attempt.questions_snapshot);
  const answers = JSON.parse(attempt.answers || '{}');
  const qIds = questions.map(q => q.id);
  const placeholders = qIds.map(() => '?').join(',');
  const fullQuestions = qIds.length
    ? db.prepare(`SELECT * FROM question_bank WHERE id IN (${placeholders})`).all(...qIds)
    : [];
  const qMap = new Map(fullQuestions.map(q => [q.id, q]));

  const enriched = questions.map(q => {
    const fullQ = qMap.get(q.id);
    return {
      ...q,
      student_answer: answers[q.id] === undefined ? null : answers[q.id],
      is_correct: fullQ ? gradeQuestionAnswer(fullQ, answers[q.id]) : false,
      correct_answer: fullQ ? JSON.parse(fullQ.correct_answer) : null,
      explanation: fullQ ? fullQ.explanation : null,
    };
  });

  res.json({ ...attempt, questions: enriched });
});

router.delete('/practice/attempts/:id', (req, res) => {
  const result = db.prepare('DELETE FROM practice_attempts WHERE id=?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'محاولة المراجعة غير موجودة' });
  res.json({ message: 'تم حذف محاولة المراجعة' });
});

// ════════════════════════════════════════════════════════
// EXAM SETTINGS
// ════════════════════════════════════════════════════════
router.get('/settings', (req, res) => {
  const settings = db.prepare('SELECT key, value FROM exam_settings').all();
  const obj = {};
  for (const s of settings) obj[s.key] = s.value;

  const exam = db.prepare('SELECT * FROM exams WHERE id=1').get();
  res.json({ settings: obj, exam });
});

router.patch('/settings', (req, res) => {
  const { title, instructions, allow_retry_global, answers_visible, maintenance_mode, allow_retry, violation_timeout_seconds, violation_penalty, time_limit_minutes } = req.body;

  const setSetting = db.prepare("INSERT OR REPLACE INTO exam_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))");

  if (allow_retry_global !== undefined) setSetting.run('allow_retry_global', allow_retry_global ? '1' : '0');
  if (answers_visible !== undefined)    setSetting.run('answers_visible', answers_visible ? '1' : '0');
  if (maintenance_mode !== undefined)   setSetting.run('maintenance_mode', maintenance_mode ? '1' : '0');

  if (title && title.trim()) db.prepare('UPDATE exams SET title=? WHERE id=1').run(title.trim());
  if (instructions !== undefined) db.prepare('UPDATE exams SET instructions=? WHERE id=1').run(instructions);
  if (allow_retry !== undefined) db.prepare('UPDATE exams SET allow_retry=? WHERE id=1').run(allow_retry ? 1 : 0);
  if (violation_timeout_seconds) db.prepare('UPDATE exams SET violation_timeout_seconds=? WHERE id=1').run(violation_timeout_seconds);
  if (violation_penalty !== undefined) db.prepare('UPDATE exams SET violation_penalty=? WHERE id=1').run(violation_penalty);
  if (time_limit_minutes !== undefined) db.prepare('UPDATE exams SET time_limit_minutes=? WHERE id=1').run(time_limit_minutes);

  res.json({ message: 'تم حفظ الإعدادات بنجاح' });
});

// ════════════════════════════════════════════════════════
// EXPORT RESULTS (CSV)
// ════════════════════════════════════════════════════════
router.get('/export', (req, res) => {
  const attempts = db.prepare(`
    SELECT u.full_name, u.username, a.attempt_number, a.score, a.total_possible,
           a.violations, a.status, a.started_at, a.submitted_at
    FROM attempts a
    JOIN users u ON u.id = a.user_id
    WHERE a.status IN ('submitted','graded')
    ORDER BY u.full_name
  `).all();

  const header = 'الاسم الكامل,اسم المستخدم,رقم المحاولة,العلامة,من,المخالفات,الحالة,تاريخ البدء,تاريخ التسليم';
  const rows = attempts.map(a =>
    `"${a.full_name}","${a.username}","${a.attempt_number}","${a.score}","${a.total_possible}","${a.violations}","${a.status}","${a.started_at}","${a.submitted_at || ''}"`
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="نتائج_الاختبار.csv"');
  res.send('\uFEFF' + [header, ...rows].join('\n')); // BOM for Excel Arabic support
});

// RESET a student's attempt (allow retry)
router.patch('/attempts/:id/reset', (req, res) => {
  db.prepare("UPDATE attempts SET status='cancelled' WHERE id=?").run(req.params.id);
  res.json({ message: 'تم إلغاء المحاولة، يمكن للطالب إعادة الاختبار' });
});

router.get('/exams', (req, res) => {
  const exams = db.prepare('SELECT id, title, total_questions, total_points, is_active FROM exams ORDER BY id').all();
  res.json(exams);
});

// ════════════════════════════════════════════════════════
// STUDENT INVITE LINKS
// ════════════════════════════════════════════════════════
router.get('/invites', (req, res) => {
  const invites = db.prepare(`
    SELECT i.id, i.username, i.exam_id, e.title as exam_title, i.created_at, i.claimed_at,
           u.id as user_id, u.full_name
    FROM student_invites i
    LEFT JOIN exams e ON e.id = i.exam_id
    LEFT JOIN users u ON u.username = i.username
    ORDER BY i.created_at DESC
  `).all();
  res.json(invites);
});

router.post('/invites', (req, res) => {
  let { username, exam_id } = req.body || {};
  const examId = parseInt(exam_id || '1', 10) || 1;
  const reserved = new Set(['api', 'css', 'js', 'fonts', 'admin', 'admin-sa', 'login', 'exam']);

  if (username && username.trim()) {
    username = username.trim();
    if (!/^[a-zA-Z0-9_-]{3,32}$/.test(username)) {
      return res.status(400).json({ error: 'اسم المستخدم يجب أن يحتوي على أحرف إنجليزية أو أرقام فقط (3 إلى 32 حرفاً)' });
    }
    if (reserved.has(username.toLowerCase())) {
      return res.status(400).json({ error: 'هذا الاسم محجوز للنظام، يرجى اختيار اسم آخر' });
    }
  } else {
    // Auto-generate unique student slug e.g. std_a7k9m2
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    let generated = '';
    for (let attempt = 0; attempt < 10; attempt++) {
      let rand = 'std_';
      for (let i = 0; i < 6; i++) rand += chars[Math.floor(Math.random() * chars.length)];
      const existsU = db.prepare('SELECT id FROM users WHERE username=?').get(rand);
      const existsI = db.prepare('SELECT id FROM student_invites WHERE username=?').get(rand);
      if (!existsU && !existsI) { generated = rand; break; }
    }
    username = generated || ('std_' + Date.now().toString(36));
  }

  const existsUser = db.prepare('SELECT id FROM users WHERE username=?').get(username);
  if (existsUser) {
    return res.status(409).json({ error: 'اسم المستخدم هذا مسجل بالفعل لطالب آخر' });
  }

  try {
    const r = db.prepare(
      'INSERT INTO student_invites (username, exam_id, created_by) VALUES (?, ?, ?)'
    ).run(username, examId, req.user.id);
    res.json({ id: r.lastInsertRowid, username, exam_id: examId, message: 'تم توليد رابط الطالب بنجاح' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'تم توليد رابط بهذا الاسم مسبقاً' });
    }
    throw e;
  }
});

router.delete('/invites/:id', (req, res) => {
  db.prepare('DELETE FROM student_invites WHERE id=?').run(req.params.id);
  res.json({ message: 'تم حذف الرابط' });
});

router.post('/invites/bulk-delete', (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) {
    return res.status(400).json({ error: 'يرجى تحديد رابط واحد على الأقل للحذف' });
  }
  const cleanIds = ids.map(Number).filter(id => Number.isInteger(id) && id > 0);
  const del = db.prepare('DELETE FROM student_invites WHERE id=?');
  const tx = db.transaction((list) => {
    let count = 0;
    for (const id of list) count += del.run(id).changes;
    return count;
  });
  const deleted = tx(cleanIds);
  res.json({ deleted, message: `تم حذف ${deleted} رابط بنجاح` });
});

router.post('/invites/bulk', (req, res) => {
  let { count, prefix, exam_id } = req.body || {};
  const examId = parseInt(exam_id || '1', 10) || 1;
  count = parseInt(count, 10);
  if (!count || count < 1 || count > 100) {
    return res.status(400).json({ error: 'يرجى إدخال عدد صحيح بين 1 و 100' });
  }

  prefix = (prefix || 'std_').trim();
  if (!/^[a-zA-Z0-9_-]{1,20}$/.test(prefix)) {
    return res.status(400).json({ error: 'البادئة يجب أن تحتوي على أحرف إنجليزية أو أرقام فقط' });
  }

  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const checkU = db.prepare('SELECT id FROM users WHERE username=?');
  const checkI = db.prepare('SELECT id FROM student_invites WHERE username=?');
  const insert = db.prepare('INSERT INTO student_invites (username, exam_id, created_by) VALUES (?, ?, ?)');

  const created = [];
  const tx = db.transaction(() => {
    const used = new Set();
    for (let idx = 0; idx < count; idx++) {
      let slug = '';
      for (let attempt = 0; attempt < 25; attempt++) {
        let rand = prefix;
        for (let i = 0; i < 6; i++) rand += chars[Math.floor(Math.random() * chars.length)];
        if (!used.has(rand) && !checkU.get(rand) && !checkI.get(rand)) {
          slug = rand;
          break;
        }
      }
      if (!slug) slug = prefix + Date.now().toString(36) + idx;
      used.add(slug);
      const r = insert.run(slug, examId, req.user.id);
      created.push({ id: r.lastInsertRowid, username: slug, exam_id: examId });
    }
  });

  tx();
  res.json({ invites: created, count: created.length, message: `تم توليد ${created.length} رابط بنجاح` });
});

router.post('/invites/qr-sheet', async (req, res) => {
  const { items } = req.body || {};
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'لا توجد روابط لتوليد رموز QR لها' });
  }
  try {
    const QRCode = require('qrcode');
    const results = await Promise.all(items.map(async (item) => ({
      username: item.username,
      url: item.url,
      full_name: item.full_name || '',
      svg: await QRCode.toString(item.url, { type: 'svg', margin: 1, width: 160 }),
    })));
    res.json({ items: results });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'تعذر توليد رموز QR' });
  }
});

module.exports = router;
