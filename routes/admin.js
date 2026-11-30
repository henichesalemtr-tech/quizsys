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

// ════════════════════════════════════════════════════════
// STUDENT INVITE LINKS
// ════════════════════════════════════════════════════════
router.get('/invites', (req, res) => {
  const invites = db.prepare(`
    SELECT i.id, i.username, i.created_at, i.claimed_at,
           u.id as user_id, u.full_name
    FROM student_invites i
    LEFT JOIN users u ON u.username = i.username
    ORDER BY i.created_at DESC
  `).all();
  res.json(invites);
});

router.post('/invites', (req, res) => {
  let { username } = req.body || {};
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
      'INSERT INTO student_invites (username, created_by) VALUES (?, ?)'
    ).run(username, req.user.id);
    res.json({ id: r.lastInsertRowid, username, message: 'تم توليد رابط الطالب بنجاح' });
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
  let { count, prefix } = req.body || {};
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
  const insert = db.prepare('INSERT INTO student_invites (username, created_by) VALUES (?, ?)');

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
      const r = insert.run(slug, req.user.id);
      created.push({ id: r.lastInsertRowid, username: slug });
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
