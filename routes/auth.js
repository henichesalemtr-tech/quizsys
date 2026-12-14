/**
 * Auth routes — login / register / profile
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../middleware/db');
const { authenticate } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'arabic_quiz_secret_2026';
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '8h';

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1').get(username.trim());
  if (!user) {
    return res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
  }

  const defaultExamId = Number(user.default_exam_id || 1);
  const token = jwt.sign(
    { id: user.id, username: user.username, full_name: user.full_name, role: user.role, default_exam_id: defaultExamId },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );

  res.json({
    token,
    user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role, default_exam_id: defaultExamId }
  });
});

// POST /api/auth/register (admin creates students)
router.post('/register', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'صلاحية مقيدة' });
  }
  const { username, password, full_name, role } = req.body;
  if (!username || !password || !full_name) {
    return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    const result = db.prepare(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)'
    ).run(username.trim(), hash, full_name.trim(), role || 'student');
    res.json({ id: result.lastInsertRowid, message: 'تم إنشاء الحساب بنجاح' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'اسم المستخدم مستخدم من قبل' });
    }
    throw e;
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  const user = db.prepare('SELECT id, username, full_name, role, default_exam_id, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

// PATCH /api/auth/change-password
router.patch('/change-password', authenticate, (req, res) => {
  const { current_password, new_password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(current_password, user.password_hash)) {
    return res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' });
  }
  const hash = bcrypt.hashSync(new_password, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user.id);
  res.json({ message: 'تم تغيير كلمة المرور بنجاح' });
});

// ════════════════════════════════════════════════════════
// INVITE LINK REGISTRATION & PASSWORD-ONLY LOGIN CHECK
// ════════════════════════════════════════════════════════

// GET /api/auth/invite/:username
router.get('/invite/:username', (req, res) => {
  const username = req.params.username.trim();
  const existingUser = db.prepare(
    "SELECT id, username, full_name, role, is_active, default_exam_id FROM users WHERE username = ?"
  ).get(username);

  if (existingUser) {
    if (existingUser.role !== 'student' || !existingUser.is_active) {
      return res.status(404).json({ exists: false, error: 'الرابط غير صالح أو غير متاح' });
    }
    const ex = db.prepare('SELECT title FROM exams WHERE id = ?').get(existingUser.default_exam_id || 1);
    return res.json({
      exists: true,
      claimed: true,
      username: existingUser.username,
      full_name: existingUser.full_name,
      exam_id: existingUser.default_exam_id || 1,
      exam_title: ex?.title || '',
    });
  }

  const invite = db.prepare(
    'SELECT i.id, i.username, i.exam_id, e.title as exam_title FROM student_invites i LEFT JOIN exams e ON e.id = i.exam_id WHERE i.username = ?'
  ).get(username);
  if (!invite) {
    return res.status(404).json({ exists: false, error: 'رابط التسجيل غير صالح أو غير موجود' });
  }

  return res.json({
    exists: true,
    claimed: false,
    username: invite.username,
    exam_id: invite.exam_id || 1,
    exam_title: invite.exam_title || '',
  });
});

// POST /api/auth/invite/:username/register
router.post('/invite/:username/register', async (req, res) => {
  const username = req.params.username.trim();
  const { first_name, last_name, password } = req.body;

  if (!first_name || !last_name || !password) {
    return res.status(400).json({ error: 'يرجى إدخال الاسم واللقب وكلمة المرور' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 4 أحرف على الأقل' });
  }

  const fullName = `${first_name.trim()} ${last_name.trim()}`;
  const hash = await bcrypt.hash(password, 10);

  const registerTx = db.transaction(() => {
    const invite = db.prepare('SELECT * FROM student_invites WHERE username = ?').get(username);
    if (!invite) {
      return { status: 404, error: 'رابط التسجيل غير صالح أو غير موجود' };
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existingUser) {
      return { status: 409, error: 'تم إنشاء الحساب مسبقاً، يرجى تسجيل الدخول بكلمة المرور' };
    }

    const examId = Number(invite.exam_id || 1);
    const result = db.prepare(
      "INSERT INTO users (username, password_hash, full_name, role, default_exam_id) VALUES (?, ?, ?, 'student', ?)"
    ).run(username, hash, fullName, examId);

    db.prepare("UPDATE student_invites SET claimed_at = datetime('now') WHERE id = ?").run(invite.id);
    return { status: 200, userId: result.lastInsertRowid, examId };
  });

  try {
    const outcome = registerTx();
    if (outcome.status !== 200) {
      return res.status(outcome.status).json({ error: outcome.error });
    }
    const user = { id: outcome.userId, username, full_name: fullName, role: 'student', default_exam_id: outcome.examId };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    res.json({ token, user, message: 'تم إنشاء الحساب بنجاح' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'تم إنشاء الحساب مسبقاً، يرجى تسجيل الدخول بكلمة المرور' });
    }
    throw e;
  }
});

module.exports = router;
