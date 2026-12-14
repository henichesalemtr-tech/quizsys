/**
 * Cloudflare Worker Entry Point for quizsys
 * Uses Cloudflare D1 (SQLite) + Static Assets + Web Crypto (JWT & PBKDF2)
 */

import QRCode from 'qrcode';
import bcrypt from 'bcryptjs';

const DEFAULT_SECRET = 'arabic_quiz_secret_2026';

const PRACTICE_SUBJECTS = {
  1: ['word', 'powerpoint', 'excel'],
  2: ['os_intro', 'file_system'],
};

const VALID_PROGRAMS = ['word', 'powerpoint', 'excel', 'os_intro', 'file_system'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const VALID_TYPES = ['mcq', 'multi', 'truefalse', 'short', 'order', 'match', 'scenario'];

// ── Response Helpers ────────────────────────────────────────────────────────
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders, ...extraHeaders },
  });
}

const err = (message, status = 400) => json({ error: message }, status);

// ── Web Crypto Password Hashing (PBKDF2 + bcrypt fallback) ──────────────────
async function hashPassword(password) {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = [...saltBytes].map(b => b.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256' },
    key, 256
  );
  const hash = [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
  return `pbkdf2:${salt}:${hash}`;
}

async function verifyPassword(password, stored) {
  if (!stored) return false;
  if (stored.startsWith('pbkdf2:')) {
    const [, salt, expected] = stored.split(':');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256' },
      key, 256
    );
    const actual = [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
    return actual === expected;
  }
  return bcrypt.compareSync(password, stored);
}

// ── Web Crypto JWT (HS256) ──────────────────────────────────────────────────
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = (str) => b64u(new TextEncoder().encode(str));

async function signJwt(payload, secret, expiresSec = 28800) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64uStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64uStr(JSON.stringify({ ...payload, iat: now, exp: now + expiresSec }));
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return `${data}.${b64u(sig)}`;
}

async function verifyJwt(token, secret) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [header, body, sig] = parts;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const sigBytes = Uint8Array.from(atob(sig.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const ok = await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(`${header}.${body}`));
  if (!ok) throw new Error('Bad signature');
  const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) throw new Error('Expired');
  return payload;
}

async function authenticate(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return { error: err('مطلوب تسجيل الدخول للمتابعة', 401) };
  try {
    const user = await verifyJwt(token, env.JWT_SECRET || DEFAULT_SECRET);
    return { user };
  } catch {
    return { error: err('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً', 403) };
  }
}

async function requireAdmin(request, env) {
  const res = await authenticate(request, env);
  if (res.error) return res;
  if (res.user.role !== 'admin') return { error: err('هذه الصفحة مخصصة للمشرفين فقط', 403) };
  return res;
}

// ── Exam Grading & Question Selection ───────────────────────────────────────
function gradeAnswer(question, studentAnswer) {
  const correct = JSON.parse(question.correct_answer);
  switch (question.type) {
    case 'mcq':
    case 'truefalse':
    case 'scenario':
      return studentAnswer === correct ? 1 : 0;
    case 'multi': {
      if (!Array.isArray(studentAnswer) || !Array.isArray(correct)) return 0;
      return [...correct].sort().join(',') === [...studentAnswer].sort().join(',') ? 1 : 0;
    }
    case 'short': {
      if (!studentAnswer) return 0;
      const norm = String(studentAnswer).toLowerCase().trim();
      return Array.isArray(correct)
        ? (correct.some(c => norm.includes(c.toLowerCase())) ? 1 : 0)
        : (norm.includes(String(correct).toLowerCase()) ? 1 : 0);
    }
    case 'order':
      return Array.isArray(studentAnswer) && Array.isArray(correct) && studentAnswer.join(',') === correct.join(',') ? 1 : 0;
    case 'match': {
      if (!studentAnswer || typeof studentAnswer !== 'object') return 0;
      const obj = typeof correct === 'string' ? JSON.parse(correct) : correct;
      return Object.entries(obj).every(([k, v]) => studentAnswer[k] === v) ? 1 : 0;
    }
    default:
      return 0;
  }
}

async function selectQuestions(db, examId = 1, excludeIds = []) {
  const dist = examId === 2
    ? [
        { program: 'os_intro', count: 10 },
        { program: 'file_system', count: 10 },
      ]
    : [
        { program: 'word', count: 7 },
        { program: 'powerpoint', count: 6 },
        { program: 'excel', count: 7 },
      ];
  const excludeSet = new Set(excludeIds);
  const selected = [];

  for (const { program, count } of dist) {
    const easyCnt = Math.round(count * 0.3);
    const hardCnt = Math.round(count * 0.2);
    const medCnt = count - easyCnt - hardCnt;

    for (const [difficulty, n] of [['easy', easyCnt], ['medium', medCnt], ['hard', hardCnt]]) {
      const { results } = await db.prepare(
        'SELECT * FROM question_bank WHERE program=? AND difficulty=? AND is_active=1 ORDER BY RANDOM()'
      ).bind(program, difficulty).all();
      const unseen = results.filter(q => !excludeSet.has(q.id));
      const seen = results.filter(q => excludeSet.has(q.id));
      const picked = [...unseen, ...seen].slice(0, n);
      selected.push(...picked);
    }
  }

  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }
  return selected;
}

async function getUserExamId(db, authUser) {
  if (authUser?.default_exam_id) return Number(authUser.default_exam_id);
  const row = await db.prepare('SELECT default_exam_id FROM users WHERE id = ?').bind(authUser.id).first();
  return Number(row?.default_exam_id || 1);
}

async function isRetryAllowedForUser(db, userId, exam) {
  const submitted = await db.prepare(
    "SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')"
  ).bind(userId, exam.id).first();
  if ((submitted?.cnt || 0) >= 2) return false;
  const globalRetry = await db.prepare("SELECT value FROM exam_settings WHERE key='allow_retry_global'").first();
  return exam.allow_retry === 1 || (globalRetry && globalRetry.value === '1');
}

// ── Open Practice Portal helpers ───────────────────────────────────────────
let practiceSchemaReady = false;

async function ensurePracticeSchema(db) {
  if (practiceSchemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS practice_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      exam_id INTEGER NOT NULL DEFAULT 1 REFERENCES exams(id),
      questions_snapshot TEXT NOT NULL,
      answers TEXT DEFAULT '{}',
      score REAL DEFAULT 0,
      total_possible REAL DEFAULT 0,
      status TEXT DEFAULT 'in_progress',
      started_at TEXT DEFAULT (datetime('now')),
      submitted_at TEXT
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_practice_exam_status ON practice_attempts(exam_id, status)'),
    db.prepare("INSERT OR IGNORE INTO exam_settings (key, value) VALUES ('practice_enabled_1', '1')"),
    db.prepare("INSERT OR IGNORE INTO exam_settings (key, value) VALUES ('practice_enabled_2', '1')"),
    db.prepare("INSERT OR IGNORE INTO exam_settings (key, value) VALUES ('practice_limit_1', '0')"),
    db.prepare("INSERT OR IGNORE INTO exam_settings (key, value) VALUES ('practice_limit_2', '0')"),
  ]);
  practiceSchemaReady = true;
}

async function getSetting(db, key) {
  const row = await db.prepare('SELECT value FROM exam_settings WHERE key=?').bind(key).first();
  return row ? row.value : null;
}

async function isPracticeEnabled(db, examId) {
  const value = await getSetting(db, `practice_enabled_${examId}`);
  return value === null || value === '1';
}

async function getPracticeLimit(db, examId) {
  const value = Number((await getSetting(db, `practice_limit_${examId}`)) || 0);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

async function activePracticeQuestions(db, examId) {
  const programs = PRACTICE_SUBJECTS[examId];
  if (!programs) return [];
  const placeholders = programs.map(() => '?').join(',');
  const { results } = await db.prepare(
    `SELECT * FROM question_bank WHERE is_active=1 AND program IN (${placeholders}) ORDER BY RANDOM()`
  ).bind(...programs).all();
  return results;
}

function practiceSnapshot(questions) {
  return questions.map(q => ({
    id: q.id, program: q.program, difficulty: q.difficulty, type: q.type,
    question_text: q.question_text, options: q.options ? JSON.parse(q.options) : null,
    image_path: q.image_path, points: q.points,
  }));
}

function practiceGradedQuestions(questions, answers, qMap) {
  let score = 0;
  let correctCount = 0;
  const graded = questions.map(q => {
    const fullQ = qMap.get(q.id);
    const studentAns = answers[q.id];
    const points = Number(q.points) || 1;
    const isCorrect = Boolean(fullQ && studentAns !== undefined && gradeAnswer(fullQ, studentAns) === 1);
    if (isCorrect) { score += points; correctCount += 1; }
    return {
      ...q,
      student_answer: studentAns === undefined ? null : studentAns,
      earned_points: isCorrect ? points : 0,
      is_correct: isCorrect,
      correct_answer: fullQ ? JSON.parse(fullQ.correct_answer) : null,
      explanation: fullQ ? fullQ.explanation : null,
    };
  });
  return { score, correct_count: correctCount, questions: graded };
}

async function loadFullQuestionMap(db, questions) {
  const qIds = questions.map(q => q.id);
  if (!qIds.length) return new Map();
  const placeholders = qIds.map(() => '?').join(',');
  const { results } = await db.prepare(`SELECT * FROM question_bank WHERE id IN (${placeholders})`).bind(...qIds).all();
  return new Map(results.map(q => [q.id, q]));
}

function computeDurationSeconds(startedAt, submittedAt) {
  if (!startedAt || !submittedAt) return null;
  const start = new Date(String(startedAt).replace(' ', 'T') + (String(startedAt).includes('Z') ? '' : 'Z')).getTime();
  const end = new Date(String(submittedAt).replace(' ', 'T') + (String(submittedAt).includes('Z') ? '' : 'Z')).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.round((end - start) / 1000);
}

function compareLeaderboardEntries(a, b) {
  if (b.percentage !== a.percentage) return b.percentage - a.percentage;
  if (b.score !== a.score) return b.score - a.score;
  if (a.duration_seconds !== null && b.duration_seconds !== null && a.duration_seconds !== b.duration_seconds) {
    return a.duration_seconds - b.duration_seconds;
  }
  return String(a.submitted_at || '').localeCompare(String(b.submitted_at || ''));
}

function buildRankedList(rows, keyFn) {
  const bestByTrainee = new Map();
  for (const row of rows) {
    const key = keyFn(row);
    if (!key) continue;
    const totalPossible = Number(row.total_possible) > 0 ? Number(row.total_possible) : 0;
    const score = Number(row.score) || 0;
    const percentage = totalPossible > 0 ? Math.round((score / totalPossible) * 1000) / 10 : 0;
    const candidate = {
      full_name: String(row.full_name || '').trim() || 'متربص',
      exam_id: Number(row.exam_id) || 1,
      exam_title: row.exam_title || '',
      score: Math.round(score * 100) / 100,
      total_possible: totalPossible,
      percentage,
      violations: Number(row.violations) || 0,
      duration_seconds: computeDurationSeconds(row.started_at, row.submitted_at),
      submitted_at: row.submitted_at || row.started_at || '',
      attempts_count: 1,
    };
    const existing = bestByTrainee.get(key);
    if (!existing) {
      bestByTrainee.set(key, candidate);
    } else {
      existing.attempts_count += 1;
      if (compareLeaderboardEntries(candidate, existing) < 0) {
        candidate.attempts_count = existing.attempts_count;
        bestByTrainee.set(key, candidate);
      }
    }
  }
  const sorted = Array.from(bestByTrainee.values()).sort(compareLeaderboardEntries);
  return sorted.map((item, idx) => ({ rank: idx + 1, ...item }));
}

async function verifyPracticeToken(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return { error: err('مطلوب بدء جلسة مراجعة صالحة', 401) };
  try {
    const payload = await verifyJwt(token, env.JWT_SECRET || DEFAULT_SECRET);
    if (payload.scope !== 'practice' || !payload.pid) {
      return { error: err('جلسة المراجعة غير صالحة', 403) };
    }
    return { payload };
  } catch {
    return { error: err('انتهت صلاحية جلسة المراجعة، يرجى البدء من جديد', 403) };
  }
}

// ── JSON import normalization ──────────────────────────────────────────────
function normalizeOptionsList(raw) {
  if (!Array.isArray(raw) || raw.length < 2) {
    throw new Error('الخيارات (options) يجب أن تكون مصفوفة تحتوي على خيارين على الأقل');
  }
  const seen = new Set();
  return raw.map((opt, idx) => {
    if (!opt || typeof opt !== 'object') throw new Error(`الخيار رقم ${idx + 1} غير صالح`);
    const id = String(opt.id ?? '').trim();
    const text = String(opt.text ?? '').trim();
    if (!id || !text) throw new Error(`الخيار رقم ${idx + 1} يجب أن يحتوي على id و text`);
    if (seen.has(id)) throw new Error(`معرّف الخيار "${id}" مكرر`);
    seen.add(id);
    return { id, text };
  });
}

function normalizeImportQuestion(raw) {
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
    options = {
      items: normalizeOptionsList(options.items ?? options.left),
      matches: normalizeOptionsList(options.matches ?? options.right),
    };
  } else if (type !== 'short') {
    options = normalizeOptionsList(options);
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
    if (!Array.isArray(correct) || !correct.length) throw new Error('correct_answer يجب أن يكون مصفوفة معرّفات');
    const normalized = correct.map(String);
    if (normalized.some(id => !optionIds.has(id))) throw new Error('correct_answer يحتوي على معرّف خيار غير موجود');
    if (new Set(normalized).size !== normalized.length) throw new Error('correct_answer يحتوي على معرّفات مكررة');
    if (type === 'order' && normalized.length !== optionIds.size) throw new Error('ترتيب صحيح (order) يجب أن يشمل جميع الخيارات');
    correct = normalized;
  } else if (type === 'match') {
    if (!correct || typeof correct !== 'object' || Array.isArray(correct)) {
      throw new Error('correct_answer لسؤال المطابقة يجب أن يكون كائن { itemId: matchId }');
    }
    const itemIds = new Set(options.items.map(o => o.id));
    const matchIds = new Set(options.matches.map(o => o.id));
    const normalized = {};
    for (const [k, v] of Object.entries(correct)) {
      if (!itemIds.has(k)) throw new Error(`correct_answer يحتوي على عنصر غير موجود: ${k}`);
      if (!matchIds.has(String(v))) throw new Error(`correct_answer يحتوي على مطابقة غير موجودة: ${v}`);
      normalized[k] = String(v);
    }
    correct = normalized;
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
    program, difficulty, type,
    question_text: questionText,
    options: options ? JSON.stringify(options) : null,
    correct_answer: JSON.stringify(correct),
    explanation: raw.explanation ? String(raw.explanation).trim() : null,
    image_path: raw.image_path ? String(raw.image_path).trim() : null,
    points,
    is_active: raw.is_active === false || raw.is_active === 0 ? 0 : 1,
  };
}

async function activePracticeCount(db, examId) {
  const programs = PRACTICE_SUBJECTS[examId] || [];
  if (!programs.length) return 0;
  const placeholders = programs.map(() => '?').join(',');
  const row = await db.prepare(
    `SELECT COUNT(*) as cnt FROM question_bank WHERE is_active=1 AND program IN (${placeholders})`
  ).bind(...programs).first();
  return row?.cnt || 0;
}

// ── Main Worker Fetch Handler ───────────────────────────────────────────────
export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const db = env.DB;

    if (!path.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      const body = (method === 'POST' || method === 'PATCH')
        ? await request.json().catch(() => ({}))
        : {};
      const secret = env.JWT_SECRET || DEFAULT_SECRET;
      const expSec = parseInt(env.JWT_EXPIRES_SECONDS || '28800', 10);

      // ══ AUTH ROUTES ═══════════════════════════════════════════════════════
      if (path === '/api/auth/login' && method === 'POST') {
        const { username, password } = body;
        if (!username || !password) return err('يرجى إدخال اسم المستخدم وكلمة المرور');
        const user = await db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1').bind(username.trim()).first();
        if (!user || !(await verifyPassword(password, user.password_hash))) {
          return err('اسم المستخدم أو كلمة المرور غير صحيحة', 401);
        }
        const defaultExamId = Number(user.default_exam_id || 1);
        const token = await signJwt({ id: user.id, username: user.username, full_name: user.full_name, role: user.role, default_exam_id: defaultExamId }, secret, expSec);
        return json({ token, user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role, default_exam_id: defaultExamId } });
      }

      if (path === '/api/auth/register' && method === 'POST') {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        const { username, password, full_name, role } = body;
        if (!username || !password || !full_name) return err('جميع الحقول مطلوبة');
        const hash = await hashPassword(password);
        try {
          const r = await db.prepare('INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)')
            .bind(username.trim(), hash, full_name.trim(), role || 'student').run();
          return json({ id: r.meta.last_row_id, message: 'تم إنشاء الحساب بنجاح' });
        } catch (e) {
          if (String(e.message).includes('UNIQUE')) return err('اسم المستخدم مستخدم من قبل', 409);
          throw e;
        }
      }

      if (path === '/api/auth/me' && method === 'GET') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const user = await db.prepare('SELECT id, username, full_name, role, default_exam_id, created_at FROM users WHERE id = ?').bind(auth.user.id).first();
        return json(user);
      }

      if (path === '/api/auth/change-password' && method === 'PATCH') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
        if (!(await verifyPassword(body.current_password, user.password_hash))) {
          return err('كلمة المرور الحالية غير صحيحة');
        }
        const hash = await hashPassword(body.new_password);
        await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(hash, auth.user.id).run();
        return json({ message: 'تم تغيير كلمة المرور بنجاح' });
      }

      const invRegMatch = path.match(/^\/api\/auth\/invite\/([^/]+)\/register$/);
      if (invRegMatch && method === 'POST') {
        const username = decodeURIComponent(invRegMatch[1]).trim();
        const { first_name, last_name, password } = body;
        if (!first_name || !last_name || !password) return err('يرجى إدخال الاسم واللقب وكلمة المرور');
        if (password.length < 4) return err('يجب أن تتكون كلمة المرور من 4 أحرف على الأقل');

        const invite = await db.prepare('SELECT * FROM student_invites WHERE username = ?').bind(username).first();
        if (!invite) return err('رابط التسجيل غير صالح أو غير موجود', 404);
        const existingUser = await db.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
        if (existingUser) return err('تم إنشاء الحساب مسبقاً، يرجى تسجيل الدخول بكلمة المرور', 409);

        const fullName = `${first_name.trim()} ${last_name.trim()}`;
        const hash = await hashPassword(password);
        const examId = Number(invite.exam_id || 1);
        const r = await db.prepare("INSERT INTO users (username, password_hash, full_name, role, default_exam_id) VALUES (?, ?, ?, 'student', ?)")
          .bind(username, hash, fullName, examId).run();
        await db.prepare("UPDATE student_invites SET claimed_at = datetime('now') WHERE id = ?").bind(invite.id).run();

        const user = { id: r.meta.last_row_id, username, full_name: fullName, role: 'student', default_exam_id: examId };
        const token = await signJwt(user, secret, expSec);
        return json({ token, user, message: 'تم إنشاء الحساب بنجاح' });
      }

      const invGetMatch = path.match(/^\/api\/auth\/invite\/([^/]+)$/);
      if (invGetMatch && method === 'GET') {
        const username = decodeURIComponent(invGetMatch[1]).trim();
        const existingUser = await db.prepare('SELECT id, username, full_name, role, is_active, default_exam_id FROM users WHERE username = ?').bind(username).first();
        if (existingUser) {
          if (existingUser.role !== 'student' || !existingUser.is_active) return json({ exists: false, error: 'الرابط غير صالح أو غير متاح' }, 404);
          const ex = await db.prepare('SELECT title FROM exams WHERE id = ?').bind(existingUser.default_exam_id || 1).first();
          return json({ exists: true, claimed: true, username: existingUser.username, full_name: existingUser.full_name, exam_id: existingUser.default_exam_id || 1, exam_title: ex?.title || '' });
        }
        const invite = await db.prepare('SELECT i.id, i.username, i.exam_id, e.title as exam_title FROM student_invites i LEFT JOIN exams e ON e.id = i.exam_id WHERE i.username = ?').bind(username).first();
        if (!invite) return json({ exists: false, error: 'رابط التسجيل غير صالح أو غير موجود' }, 404);
        return json({ exists: true, claimed: false, username: invite.username, exam_id: invite.exam_id || 1, exam_title: invite.exam_title || '' });
      }

      // ══ OPEN PRACTICE ROUTES ══════════════════════════════════════════════
      if (path === '/api/practice/info' && method === 'GET') {
        await ensurePracticeSchema(db);
        const { results: exams } = await db.prepare('SELECT id, title, total_questions FROM exams WHERE is_active=1 ORDER BY id').all();
        const subjects = [];
        for (const e of exams.filter(x => PRACTICE_SUBJECTS[x.id])) {
          const count = await activePracticeCount(db, e.id);
          subjects.push({
            exam_id: e.id,
            exam_title: e.title,
            enabled: (await isPracticeEnabled(db, e.id)) && count > 0,
            question_count: count,
            limit: await getPracticeLimit(db, e.id),
            programs: PRACTICE_SUBJECTS[e.id],
          });
        }
        return json({ subjects, enabled: subjects.some(s => s.enabled) });
      }

      if (path === '/api/practice/start' && method === 'POST') {
        await ensurePracticeSchema(db);
        const fullName = String(body.full_name || '').trim().replace(/\s+/g, ' ');
        const examId = parseInt(body.exam_id, 10) || 1;
        if (fullName.length < 2) return err('يرجى إدخال الاسم الكامل (حرفان على الأقل)');
        if (fullName.length > 80) return err('الاسم طويل جداً، يرجى اختصاره');
        if (!PRACTICE_SUBJECTS[examId]) return err('القسم المختار غير صالح');

        const exam = await db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').bind(examId).first();
        if (!exam) return err('هذا القسم غير متاح حالياً', 404);
        if (!(await isPracticeEnabled(db, examId))) return err('بوابة المراجعة لهذا القسم معطّلة حالياً', 403);

        let questions = await activePracticeQuestions(db, examId);
        if (!questions.length) return err('لا توجد أسئلة متاحة لهذا القسم بعد', 404);
        const limit = await getPracticeLimit(db, examId);
        if (limit > 0) questions = questions.slice(0, limit);

        const snapshot = practiceSnapshot(questions);
        const totalPossible = snapshot.reduce((sum, q) => sum + (Number(q.points) || 1), 0);
        const r = await db.prepare(
          `INSERT INTO practice_attempts (full_name, exam_id, questions_snapshot, answers, total_possible)
           VALUES (?, ?, ?, '{}', ?)`
        ).bind(fullName, examId, JSON.stringify(snapshot), totalPossible).run();

        const attemptId = r.meta.last_row_id;
        const token = await signJwt({ pid: attemptId, exam_id: examId, scope: 'practice' }, secret, 21600);

        return json({
          token, attempt_id: attemptId, full_name: fullName, exam_id: examId,
          exam_title: exam.title, total_possible: totalPossible, questions: snapshot, answers: {},
        });
      }

      if (path === '/api/practice/answer' && method === 'PATCH') {
        await ensurePracticeSchema(db);
        const auth = await verifyPracticeToken(request, env);
        if (auth.error) return auth.error;
        if (Number(body.attempt_id) !== Number(auth.payload.pid)) return err('جلسة المراجعة غير صالحة', 403);

        const attempt = await db.prepare("SELECT * FROM practice_attempts WHERE id=? AND status='in_progress'").bind(auth.payload.pid).first();
        if (!attempt) return err('لم يتم العثور على المحاولة أو تم تسليمها', 404);

        const snapshot = JSON.parse(attempt.questions_snapshot);
        if (!snapshot.some(q => Number(q.id) === Number(body.question_id))) return err('السؤال لا ينتمي إلى هذه المحاولة');
        const answers = JSON.parse(attempt.answers || '{}');
        answers[body.question_id] = body.answer;
        await db.prepare('UPDATE practice_attempts SET answers=? WHERE id=?').bind(JSON.stringify(answers), attempt.id).run();
        return json({ saved: true });
      }

      if (path === '/api/practice/submit' && method === 'POST') {
        await ensurePracticeSchema(db);
        const auth = await verifyPracticeToken(request, env);
        if (auth.error) return auth.error;
        if (Number(body.attempt_id) !== Number(auth.payload.pid)) return err('جلسة المراجعة غير صالحة', 403);

        const attempt = await db.prepare("SELECT * FROM practice_attempts WHERE id=? AND status='in_progress'").bind(auth.payload.pid).first();
        if (!attempt) return err('المحاولة غير موجودة أو تم تسليمها مسبقاً', 404);

        const questions = JSON.parse(attempt.questions_snapshot);
        const savedAnswers = JSON.parse(attempt.answers || '{}');
        const answers = (body.answers && typeof body.answers === 'object')
          ? { ...savedAnswers, ...body.answers }
          : savedAnswers;
        const qMap = await loadFullQuestionMap(db, questions);
        const graded = practiceGradedQuestions(questions, answers, qMap);
        const totalPossible = attempt.total_possible || graded.questions.reduce((s, q) => s + (Number(q.points) || 1), 0);

        await db.prepare("UPDATE practice_attempts SET status='submitted', submitted_at=datetime('now'), answers=?, score=?, total_possible=? WHERE id=? AND status='in_progress'")
          .bind(JSON.stringify(answers), graded.score, totalPossible, attempt.id).run();

        const exam = await db.prepare('SELECT title FROM exams WHERE id=?').bind(attempt.exam_id).first();
        return json({
          attempt_id: attempt.id, full_name: attempt.full_name, exam_id: attempt.exam_id,
          exam_title: exam?.title || '', score: graded.score, total_possible: totalPossible,
          correct_count: graded.correct_count, wrong_count: questions.length - graded.correct_count,
          submitted_at: new Date().toISOString(), questions: graded.questions,
        });
      }

      const practiceResultMatch = path.match(/^\/api\/practice\/result\/(\d+)$/);
      if (practiceResultMatch && method === 'GET') {
        await ensurePracticeSchema(db);
        const auth = await verifyPracticeToken(request, env);
        if (auth.error) return auth.error;
        if (Number(practiceResultMatch[1]) !== Number(auth.payload.pid)) return err('جلسة المراجعة غير صالحة', 403);

        const attempt = await db.prepare('SELECT * FROM practice_attempts WHERE id=?').bind(auth.payload.pid).first();
        if (!attempt) return err('لم يتم العثور على النتيجة', 404);
        if (attempt.status === 'in_progress') return err('لم يتم تسليم المراجعة بعد');

        const questions = JSON.parse(attempt.questions_snapshot);
        const answers = JSON.parse(attempt.answers || '{}');
        const qMap = await loadFullQuestionMap(db, questions);
        const graded = practiceGradedQuestions(questions, answers, qMap);
        const exam = await db.prepare('SELECT title FROM exams WHERE id=?').bind(attempt.exam_id).first();
        return json({
          attempt_id: attempt.id, full_name: attempt.full_name, exam_id: attempt.exam_id,
          exam_title: exam?.title || '', score: attempt.score, total_possible: attempt.total_possible,
          correct_count: graded.correct_count, wrong_count: questions.length - graded.correct_count,
          submitted_at: attempt.submitted_at, questions: graded.questions,
        });
      }

      // ══ LEADERBOARD & TOP 10 ROUTES ═════════════════════════════════════════
      if (path === '/api/leaderboard' && method === 'GET') {
        await ensurePracticeSchema(db);
        const type = url.searchParams.get('type') === 'practice' ? 'practice' : 'exam';
        const rawExamId = String(url.searchParams.get('exam_id') || 'all');
        const examId = /^\d+$/.test(rawExamId) ? parseInt(rawExamId, 10) : null;
        const limit = /^\d+$/.test(String(url.searchParams.get('limit') || '')) ? parseInt(url.searchParams.get('limit'), 10) : 0;

        const { results: exams } = await db.prepare('SELECT id, title FROM exams WHERE is_active=1 ORDER BY id ASC').all();

        let rows = [];
        if (type === 'practice') {
          const sql = examId
            ? `SELECT pa.id, pa.full_name, pa.exam_id, e.title as exam_title, pa.score, pa.total_possible, pa.started_at, pa.submitted_at
               FROM practice_attempts pa LEFT JOIN exams e ON e.id = pa.exam_id
               WHERE pa.status = 'submitted' AND pa.exam_id = ?`
            : `SELECT pa.id, pa.full_name, pa.exam_id, e.title as exam_title, pa.score, pa.total_possible, pa.started_at, pa.submitted_at
               FROM practice_attempts pa LEFT JOIN exams e ON e.id = pa.exam_id
               WHERE pa.status = 'submitted'`;
          const res = examId ? await db.prepare(sql).bind(examId).all() : await db.prepare(sql).all();
          rows = res.results || [];
        } else {
          const sql = examId
            ? `SELECT a.id, a.user_id, u.full_name, a.exam_id, e.title as exam_title, a.score, a.total_possible, a.violations, a.started_at, a.submitted_at
               FROM attempts a JOIN users u ON u.id = a.user_id LEFT JOIN exams e ON e.id = a.exam_id
               WHERE a.status IN ('submitted','graded') AND u.role = 'student' AND a.exam_id = ?`
            : `SELECT a.id, a.user_id, u.full_name, a.exam_id, e.title as exam_title, a.score, a.total_possible, a.violations, a.started_at, a.submitted_at
               FROM attempts a JOIN users u ON u.id = a.user_id LEFT JOIN exams e ON e.id = a.exam_id
               WHERE a.status IN ('submitted','graded') AND u.role = 'student'`;
          const res = examId ? await db.prepare(sql).bind(examId).all() : await db.prepare(sql).all();
          rows = res.results || [];
        }

        const ranked = buildRankedList(rows, (r) =>
          type === 'practice'
            ? String(r.full_name || '').trim().toLowerCase()
            : String(r.user_id)
        );
        const items = limit > 0 ? ranked.slice(0, limit) : ranked;
        return json({
          type,
          exam_id: examId ? String(examId) : 'all',
          exams: exams || [],
          total_participants: ranked.length,
          items,
        });
      }

      // ══ EXAM ROUTES ═══════════════════════════════════════════════════════
      if (path === '/api/exam/public-info' && method === 'GET') {
        const reqExamId = parseInt(url.searchParams.get('exam_id') || '1', 10) || 1;
        const exam = await db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').bind(reqExamId).first();
        if (!exam) return err('الاختبار غير متاح حالياً', 404);
        const maint = await db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").first();
        return json({
          id: exam.id,
          title: exam.title,
          instructions: exam.instructions,
          total_questions: exam.total_questions,
          total_points: exam.total_points,
          time_limit_minutes: exam.time_limit_minutes,
          violation_timeout_seconds: exam.violation_timeout_seconds,
          allow_retry: exam.allow_retry === 1,
          maintenance: maint?.value === '1',
        });
      }

      if (path === '/api/exam/check' && method === 'GET') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        if (auth.user.role === 'admin') return json({ status: 'admin' });
        const examId = await getUserExamId(db, auth.user);
        const exam = await db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').bind(examId).first();
        if (!exam) return json({ status: 'unavailable' });
        const maint = await db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").first();
        if (maint?.value === '1') return json({ status: 'maintenance' });

        const inProg = await db.prepare("SELECT id FROM attempts WHERE user_id=? AND exam_id=? AND status='in_progress'").bind(auth.user.id, examId).first();
        if (inProg) return json({ status: 'in_progress', attempt_id: inProg.id, exam_id: examId });

        const submitted = await db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')").bind(auth.user.id, examId).first();
        if ((submitted?.cnt || 0) > 0) {
          const canRetry = await isRetryAllowedForUser(db, auth.user.id, exam);
          return json({ status: 'submitted', attempt_count: submitted.cnt, can_retry: canRetry, exam_id: examId });
        }
        return json({ status: 'ready', exam_id: examId });
      }

      if (path === '/api/exam/info' && method === 'GET') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const examId = auth.user.role === 'admin' ? 1 : await getUserExamId(db, auth.user);
        const exam = await db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').bind(examId).first();
        if (!exam) return err('الاختبار غير متاح حالياً', 404);
        const maint = await db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").first();
        if (maint?.value === '1') return err('الاختبار في وضع الصيانة حالياً، يرجى المحاولة لاحقاً', 503);
        return json({
          id: exam.id, title: exam.title, instructions: exam.instructions,
          total_questions: exam.total_questions, total_points: exam.total_points,
          time_limit_minutes: exam.time_limit_minutes, violation_timeout_seconds: exam.violation_timeout_seconds,
          allow_retry: exam.allow_retry,
        });
      }

      if (path === '/api/exam/start' && method === 'POST') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        if (auth.user.role === 'admin') return err('المشرفون لا يمكنهم إجراء الاختبار', 403);

        const examId = await getUserExamId(db, auth.user);
        const exam = await db.prepare('SELECT * FROM exams WHERE id=? AND is_active=1').bind(examId).first();
        if (!exam) return err('الاختبار غير متاح', 404);

        const existing = await db.prepare("SELECT * FROM attempts WHERE user_id=? AND exam_id=? AND status='in_progress'").bind(auth.user.id, examId).first();
        if (existing) {
          const { results: vRows } = await db.prepare('SELECT DISTINCT question_id FROM violations WHERE attempt_id=? AND penalized=1 AND question_id IS NOT NULL').bind(existing.id).all();
          return json({
            attempt_id: existing.id,
            exam_id: examId,
            questions: JSON.parse(existing.questions_snapshot),
            answers: JSON.parse(existing.answers || '{}'),
            violated_questions: vRows.map(r => r.question_id),
            resumed: true,
          });
        }

        const submitted = await db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')").bind(auth.user.id, examId).first();
        if ((submitted?.cnt || 0) > 0 && !(await isRetryAllowedForUser(db, auth.user.id, exam))) {
          return err('لقد استنفدت المحاولات المتاحة للاختبار.', 403);
        }

        const { results: prevAttempts } = await db.prepare("SELECT questions_snapshot FROM attempts WHERE user_id=? AND exam_id=? AND status IN ('submitted','graded')").bind(auth.user.id, examId).all();
        const excludeIds = [];
        for (const a of prevAttempts) {
          try { JSON.parse(a.questions_snapshot).forEach(q => excludeIds.push(q.id)); } catch {}
        }

        const questions = await selectQuestions(db, examId, excludeIds);
        const snapshot = questions.map(q => ({
          id: q.id, program: q.program, difficulty: q.difficulty, type: q.type,
          question_text: q.question_text, options: q.options ? JSON.parse(q.options) : null,
          image_path: q.image_path, points: q.points,
        }));

        const r = await db.prepare("INSERT INTO attempts (user_id, exam_id, attempt_number, questions_snapshot, answers) VALUES (?, ?, ?, ?, '{}')")
          .bind(auth.user.id, examId, (submitted?.cnt || 0) + 1, JSON.stringify(snapshot)).run();

        return json({ attempt_id: r.meta.last_row_id, exam_id: examId, questions: snapshot, answers: {}, violated_questions: [], resumed: false });
      }

      if (path === '/api/exam/answer' && method === 'PATCH') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const { attempt_id, question_id, answer } = body;
        const attempt = await db.prepare("SELECT * FROM attempts WHERE id=? AND user_id=? AND status='in_progress'").bind(attempt_id, auth.user.id).first();
        if (!attempt) return err('لم يتم العثور على المحاولة أو تم إنهاؤها', 404);
        const viol = await db.prepare('SELECT id FROM violations WHERE attempt_id=? AND question_id=? AND penalized=1 LIMIT 1').bind(attempt_id, question_id).first();
        if (viol) return err('تم إلغاء هذا السؤال بسبب مخالفة المراقبة', 403);

        const answers = JSON.parse(attempt.answers || '{}');
        answers[question_id] = answer;
        await db.prepare('UPDATE attempts SET answers=? WHERE id=?').bind(JSON.stringify(answers), attempt_id).run();
        return json({ saved: true });
      }

      if (path === '/api/exam/submit' && method === 'POST') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const { attempt_id, answers: finalPayload } = body;
        const attempt = await db.prepare("SELECT * FROM attempts WHERE id=? AND user_id=? AND status='in_progress'").bind(attempt_id, auth.user.id).first();
        if (!attempt) return err('المحاولة غير موجودة أو تم تسليمها مسبقاً', 404);

        const questions = JSON.parse(attempt.questions_snapshot);
        const savedAnswers = JSON.parse(attempt.answers || '{}');
        const answers = (finalPayload && typeof finalPayload === 'object') ? { ...savedAnswers, ...finalPayload } : savedAnswers;

        const { results: vRows } = await db.prepare('SELECT DISTINCT question_id FROM violations WHERE attempt_id=? AND penalized=1 AND question_id IS NOT NULL').bind(attempt_id).all();
        const violatedSet = new Set(vRows.map(r => r.question_id));

        const qIds = questions.map(q => q.id);
        const placeholders = qIds.map(() => '?').join(',');
        const fullQuestions = qIds.length
          ? (await db.prepare(`SELECT * FROM question_bank WHERE id IN (${placeholders})`).bind(...qIds).all()).results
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
        const finalScore = Math.max(0, score);
        const upd = await db.prepare("UPDATE attempts SET status='submitted', submitted_at=datetime('now'), answers=?, score=?, graded_at=datetime('now') WHERE id=? AND status='in_progress'")
          .bind(JSON.stringify(answers), finalScore, attempt_id).run();
        if (!upd.meta.changes) return err('تم تسليم المحاولة مسبقاً', 409);

        const exam = await db.prepare('SELECT * FROM exams WHERE id=?').bind(attempt.exam_id || 1).first();
        const answersVisible = await db.prepare("SELECT value FROM exam_settings WHERE key='answers_visible'").first();
        const showAnswers = answersVisible?.value === '1';
        const canRetry = await isRetryAllowedForUser(db, auth.user.id, exam);

        return json({
          score: finalScore,
          total_possible: attempt.total_possible,
          correct_count: score,
          wrong_count: questions.length - score,
          violations,
          penalty: violations,
          status: 'submitted',
          can_retry: canRetry,
          questions: showAnswers ? gradedQuestions : gradedQuestions.map(gq => ({ ...gq, correct_answer: undefined, explanation: undefined })),
        });
      }

      const resMatch = path.match(/^\/api\/exam\/result\/(\d+)$/);
      if (resMatch && method === 'GET') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const attempt = await db.prepare('SELECT * FROM attempts WHERE id=? AND user_id=?').bind(resMatch[1], auth.user.id).first();
        if (!attempt) return err('لم يتم العثور على النتيجة', 404);
        if (attempt.status === 'in_progress') return err('لم يتم تسليم الاختبار بعد');

        const { results: violationsList } = await db.prepare('SELECT * FROM violations WHERE attempt_id=?').bind(attempt.id).all();
        const answersVisible = await db.prepare("SELECT value FROM exam_settings WHERE key='answers_visible'").first();
        const showAnswers = answersVisible?.value === '1';

        const questions = JSON.parse(attempt.questions_snapshot);
        const answers = JSON.parse(attempt.answers || '{}');
        const qIds = questions.map(q => q.id);
        const placeholders = qIds.map(() => '?').join(',');
        const fullQuestions = qIds.length
          ? (await db.prepare(`SELECT * FROM question_bank WHERE id IN (${placeholders})`).bind(...qIds).all()).results
          : [];
        const qMap = new Map(fullQuestions.map(fq => [fq.id, fq]));

        const enriched = questions.map(q => {
          const fullQ = qMap.get(q.id);
          const studentAns = answers[q.id];
          const earned = (fullQ && studentAns !== undefined) ? gradeAnswer(fullQ, studentAns) : 0;
          return {
            ...q,
            student_answer: studentAns,
            earned_points: earned,
            is_correct: earned === q.points,
            ...(showAnswers && fullQ ? { correct_answer: JSON.parse(fullQ.correct_answer), explanation: fullQ.explanation } : {}),
          };
        });

        return json({
          attempt_id: attempt.id, score: attempt.score, total_possible: attempt.total_possible,
          violations: attempt.violations, status: attempt.status, started_at: attempt.started_at,
          submitted_at: attempt.submitted_at, questions: enriched, violations_detail: violationsList,
        });
      }

      if (path === '/api/exam/my-attempts' && method === 'GET') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const { results } = await db.prepare(
          'SELECT id, attempt_number, score, total_possible, violations, status, started_at, submitted_at FROM attempts WHERE user_id=? ORDER BY started_at DESC'
        ).bind(auth.user.id).all();
        return json(results);
      }

      // ══ VIOLATIONS ROUTES ═════════════════════════════════════════════════
      if (path === '/api/violations/record' && method === 'POST') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const { attempt_id, question_id, violation_type, duration_seconds } = body;
        const attempt = await db.prepare("SELECT * FROM attempts WHERE id=? AND user_id=? AND status='in_progress'").bind(attempt_id, auth.user.id).first();
        if (!attempt) return err('لم يتم العثور على المحاولة', 404);

        const exam = await db.prepare('SELECT * FROM exams WHERE id=?').bind(attempt.exam_id || 1).first();
        const penalized = duration_seconds >= (exam?.violation_timeout_seconds || 5) ? 1 : 0;
        await db.prepare('INSERT INTO violations (attempt_id, question_id, violation_type, duration_seconds, penalized) VALUES (?, ?, ?, ?, ?)')
          .bind(attempt_id, question_id || null, violation_type, duration_seconds, penalized).run();

        if (penalized) {
          await db.prepare('UPDATE attempts SET violations = violations + 1 WHERE id=?').bind(attempt_id).run();
          if (question_id) {
            const answers = JSON.parse(attempt.answers || '{}');
            if (answers[question_id] !== undefined) {
              delete answers[question_id];
              await db.prepare('UPDATE attempts SET answers=? WHERE id=?').bind(JSON.stringify(answers), attempt_id).run();
            }
          }
        }
        const updated = await db.prepare('SELECT violations FROM attempts WHERE id=?').bind(attempt_id).first();
        return json({
          recorded: true,
          penalized,
          total_violations: updated.violations,
          message: penalized ? `تم تسجيل مخالفة. إجمالي المخالفات: ${updated.violations}` : 'تم تسجيل غياب قصير دون عقوبة',
        });
      }

      // ══ ADMIN ROUTES ══════════════════════════════════════════════════════
      if (path.startsWith('/api/admin/')) {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;

        if (path === '/api/admin/stats' && method === 'GET') {
          const totalStudents = (await db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role='student'").first()).cnt;
          const totalAttempts = (await db.prepare('SELECT COUNT(*) as cnt FROM attempts').first()).cnt;
          const submitted = (await db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE status IN ('submitted','graded')").first()).cnt;
          const inProgress = (await db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE status='in_progress'").first()).cnt;
          const avgScore = (await db.prepare("SELECT ROUND(AVG(score),2) as avg FROM attempts WHERE status IN ('submitted','graded')").first()).avg;
          const totalViolations = (await db.prepare('SELECT SUM(violations) as total FROM attempts').first()).total;
          const questionsCount = (await db.prepare('SELECT COUNT(*) as cnt FROM question_bank WHERE is_active=1').first()).cnt;
          const { results: distribution } = await db.prepare(`
            SELECT CASE WHEN score >= 18 THEN 'ممتاز (18-20)' WHEN score >= 15 THEN 'جيد جداً (15-17)'
              WHEN score >= 12 THEN 'جيد (12-14)' WHEN score >= 10 THEN 'مقبول (10-11)' ELSE 'ضعيف (أقل من 10)' END as grade_label,
              COUNT(*) as count
            FROM attempts WHERE status IN ('submitted','graded') GROUP BY grade_label
          `).all();
          return json({ totalStudents, totalAttempts, submitted, inProgress, avgScore: avgScore || 0, totalViolations: totalViolations || 0, questionsCount, distribution });
        }

        if (path === '/api/admin/students' && method === 'GET') {
          const { results } = await db.prepare(`
            SELECT u.id, u.username, u.full_name, u.role, u.created_at, u.is_active,
              COUNT(a.id) as attempt_count, MAX(a.score) as best_score
            FROM users u LEFT JOIN attempts a ON a.user_id = u.id
            WHERE u.role = 'student' GROUP BY u.id ORDER BY u.full_name
          `).all();
          return json(results);
        }

        if (path === '/api/admin/students' && method === 'POST') {
          const { username, password, full_name } = body;
          if (!username || !password || !full_name) return err('جميع الحقول مطلوبة');
          const hash = await hashPassword(password);
          try {
            const r = await db.prepare("INSERT INTO users (username, password_hash, full_name, role) VALUES (?,?,?,'student')")
              .bind(username.trim(), hash, full_name.trim()).run();
            return json({ id: r.meta.last_row_id, message: 'تم إنشاء حساب الطالب بنجاح' });
          } catch (e) {
            if (String(e.message).includes('UNIQUE')) return err('اسم المستخدم مستخدم بالفعل', 409);
            throw e;
          }
        }

        if (path === '/api/admin/students/bulk-delete' && method === 'POST') {
          const ids = (body.ids || []).map(Number).filter(n => Number.isInteger(n) && n > 0);
          if (!ids.length) return err('يرجى تحديد طالب واحد على الأقل للحذف');
          let deleted = 0;
          for (const id of ids) {
            const stu = await db.prepare("SELECT username FROM users WHERE id=? AND role='student'").bind(id).first();
            if (!stu) continue;
            await db.prepare('DELETE FROM violations WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=?)').bind(id).run();
            await db.prepare('DELETE FROM attempts WHERE user_id=?').bind(id).run();
            await db.prepare('DELETE FROM student_invites WHERE username=?').bind(stu.username).run();
            const r = await db.prepare("DELETE FROM users WHERE id=? AND role='student'").bind(id).run();
            deleted += r.meta.changes || 0;
          }
          return json({ deleted, message: `تم حذف ${deleted} طالب بنجاح` });
        }

        const stuMatch = path.match(/^\/api\/admin\/students\/(\d+)$/);
        if (stuMatch && method === 'PATCH') {
          const id = stuMatch[1];
          const user = await db.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
          if (!user) return err('الطالب غير موجود', 404);
          if (body.full_name) await db.prepare('UPDATE users SET full_name=? WHERE id=?').bind(body.full_name, id).run();
          if (body.is_active !== undefined) await db.prepare('UPDATE users SET is_active=? WHERE id=?').bind(body.is_active ? 1 : 0, id).run();
          if (body.password) await db.prepare('UPDATE users SET password_hash=? WHERE id=?').bind(await hashPassword(body.password), id).run();
          return json({ message: 'تم تحديث بيانات الطالب' });
        }

        if (stuMatch && method === 'DELETE') {
          const id = stuMatch[1];
          const stu = await db.prepare("SELECT username FROM users WHERE id=? AND role='student'").bind(id).first();
          if (!stu) return err('الطالب غير موجود', 404);
          await db.prepare('DELETE FROM violations WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=?)').bind(id).run();
          await db.prepare('DELETE FROM attempts WHERE user_id=?').bind(id).run();
          await db.prepare('DELETE FROM student_invites WHERE username=?').bind(stu.username).run();
          await db.prepare("DELETE FROM users WHERE id=? AND role='student'").bind(id).run();
          return json({ message: 'تم حذف الطالب بنجاح' });
        }

        if (path === '/api/admin/attempts' && method === 'GET') {
          const { results } = await db.prepare(`
            SELECT a.*, u.full_name, u.username,
              (SELECT COUNT(*) FROM violations v WHERE v.attempt_id=a.id AND v.penalized=1) as penalized_violations
            FROM attempts a JOIN users u ON u.id = a.user_id ORDER BY a.started_at DESC LIMIT 200
          `).all();
          return json(results);
        }

        const attResetMatch = path.match(/^\/api\/admin\/attempts\/(\d+)\/reset$/);
        if (attResetMatch && method === 'PATCH') {
          await db.prepare("UPDATE attempts SET status='cancelled' WHERE id=?").bind(attResetMatch[1]).run();
          return json({ message: 'تم إلغاء المحاولة، يمكن للطالب إعادة الاختبار' });
        }

        const attMatch = path.match(/^\/api\/admin\/attempts\/(\d+)$/);
        if (attMatch && method === 'GET') {
          const attempt = await db.prepare('SELECT a.*, u.full_name, u.username FROM attempts a JOIN users u ON u.id = a.user_id WHERE a.id=?').bind(attMatch[1]).first();
          if (!attempt) return err('المحاولة غير موجودة', 404);
          const { results: violations } = await db.prepare('SELECT * FROM violations WHERE attempt_id=?').bind(attMatch[1]).all();
          return json({ ...attempt, violations });
        }

        if (path === '/api/admin/questions' && method === 'GET') {
          let q = 'SELECT * FROM question_bank WHERE 1=1';
          const params = [];
          for (const k of ['program', 'difficulty', 'type']) {
            const v = url.searchParams.get(k);
            if (v) { q += ` AND ${k}=?`; params.push(v); }
          }
          q += ' ORDER BY program, difficulty, id';
          const { results } = await db.prepare(q).bind(...params).all();
          return json(results);
        }

        if (path === '/api/admin/questions/import' && method === 'POST') {
          const payload = Array.isArray(body) ? body : body.questions;
          if (!Array.isArray(payload) || !payload.length) return err('يرجى إرسال مصفوفة أسئلة في الحقل questions');
          if (payload.length > 500) return err('الحد الأقصى للاستيراد في المرة الواحدة هو 500 سؤال');

          const valid = [];
          const errors = [];
          payload.forEach((raw, index) => {
            try {
              valid.push(normalizeImportQuestion(raw));
            } catch (e) {
              errors.push({ index: index + 1, error: e.message });
            }
          });

          let imported = 0;
          if (valid.length) {
            const statements = valid.map(q => db.prepare(`
              INSERT INTO question_bank
                (program, difficulty, type, question_text, options, correct_answer, explanation, image_path, points, is_active)
              VALUES (?,?,?,?,?,?,?,?,?,?)
            `).bind(q.program, q.difficulty, q.type, q.question_text, q.options,
              q.correct_answer, q.explanation, q.image_path, q.points, q.is_active));
            await db.batch(statements);
            imported = valid.length;
          }

          return json({
            imported,
            skipped: errors.length,
            total: payload.length,
            errors: errors.slice(0, 50),
            message: `تم استيراد ${imported} سؤالاً${errors.length ? ` وتخطي ${errors.length}` : ''}`,
          });
        }

        const qMatch = path.match(/^\/api\/admin\/questions\/(\d+)$/);
        if (qMatch && method === 'DELETE') {
          await db.prepare('UPDATE question_bank SET is_active=0 WHERE id=?').bind(qMatch[1]).run();
          return json({ message: 'تم حذف السؤال' });
        }

        if (path === '/api/admin/settings' && method === 'GET') {
          const { results } = await db.prepare('SELECT key, value FROM exam_settings').all();
          const settings = Object.fromEntries(results.map(r => [r.key, r.value]));
          const exam = await db.prepare('SELECT * FROM exams WHERE id=1').first();
          return json({ settings, exam });
        }

        if (path === '/api/admin/settings' && method === 'PATCH') {
          const { title, instructions, allow_retry_global, answers_visible, maintenance_mode, allow_retry, violation_timeout_seconds, violation_penalty, time_limit_minutes } = body;
          for (const [k, v] of [['allow_retry_global', allow_retry_global], ['answers_visible', answers_visible], ['maintenance_mode', maintenance_mode]]) {
            if (v !== undefined) {
              await db.prepare("INSERT OR REPLACE INTO exam_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))").bind(k, v ? '1' : '0').run();
            }
          }
          if (title && title.trim()) await db.prepare('UPDATE exams SET title=? WHERE id=1').bind(title.trim()).run();
          if (instructions !== undefined) await db.prepare('UPDATE exams SET instructions=? WHERE id=1').bind(instructions).run();
          if (allow_retry !== undefined) await db.prepare('UPDATE exams SET allow_retry=? WHERE id=1').bind(allow_retry ? 1 : 0).run();
          if (violation_timeout_seconds) await db.prepare('UPDATE exams SET violation_timeout_seconds=? WHERE id=1').bind(violation_timeout_seconds).run();
          if (violation_penalty !== undefined) await db.prepare('UPDATE exams SET violation_penalty=? WHERE id=1').bind(violation_penalty).run();
          if (time_limit_minutes !== undefined) await db.prepare('UPDATE exams SET time_limit_minutes=? WHERE id=1').bind(time_limit_minutes).run();
          return json({ message: 'تم حفظ الإعدادات بنجاح' });
        }

        if (path === '/api/admin/export' && method === 'GET') {
          const { results } = await db.prepare(`
            SELECT u.full_name, u.username, a.attempt_number, a.score, a.total_possible, a.violations, a.status, a.started_at, a.submitted_at
            FROM attempts a JOIN users u ON u.id = a.user_id WHERE a.status IN ('submitted','graded') ORDER BY u.full_name
          `).all();
          const header = 'الاسم الكامل,اسم المستخدم,رقم المحاولة,العلامة,من,المخالفات,الحالة,تاريخ البدء,تاريخ التسليم';
          const rows = results.map(a => `"${a.full_name}","${a.username}","${a.attempt_number}","${a.score}","${a.total_possible}","${a.violations}","${a.status}","${a.started_at}","${a.submitted_at || ''}"`);
          return new Response('\uFEFF' + [header, ...rows].join('\n'), {
            headers: {
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="نتائج_الاختبار.csv"',
              ...corsHeaders,
            },
          });
        }

        if (path === '/api/admin/exams' && method === 'GET') {
          const { results } = await db.prepare('SELECT id, title, total_questions, total_points, is_active FROM exams ORDER BY id').all();
          return json(results);
        }

        // ── Open practice portal management ──
        if (path === '/api/admin/practice/settings' && method === 'GET') {
          await ensurePracticeSchema(db);
          const { results } = await db.prepare("SELECT key, value FROM exam_settings WHERE key LIKE 'practice_%'").all();
          const settings = Object.fromEntries(results.map(r => [r.key, r.value]));
          const subjects = [];
          for (const [examId, title] of [[1, 'المكتبيات — Microsoft Office'], [2, 'أنظمة التشغيل ونظام الملفات']]) {
            subjects.push({
              exam_id: examId,
              title,
              enabled: settings[`practice_enabled_${examId}`] !== '0',
              limit: Number(settings[`practice_limit_${examId}`] || 0) || 0,
              question_count: await activePracticeCount(db, examId),
            });
          }
          return json({ settings, subjects });
        }

        if (path === '/api/admin/practice/settings' && method === 'PATCH') {
          await ensurePracticeSchema(db);
          const enabled = body.enabled || {};
          const limit = body.limit || {};
          for (const examId of [1, 2]) {
            if (enabled[examId] !== undefined) {
              await db.prepare("INSERT OR REPLACE INTO exam_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))")
                .bind(`practice_enabled_${examId}`, enabled[examId] ? '1' : '0').run();
            }
            if (limit[examId] !== undefined) {
              const n = Number(limit[examId]);
              await db.prepare("INSERT OR REPLACE INTO exam_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))")
                .bind(`practice_limit_${examId}`, String(Number.isFinite(n) && n > 0 ? Math.floor(n) : 0)).run();
            }
          }
          return json({ message: 'تم حفظ إعدادات بوابة المراجعة' });
        }

        if (path === '/api/admin/practice/attempts' && method === 'GET') {
          await ensurePracticeSchema(db);
          const examId = url.searchParams.get('exam_id');
          let q = `SELECT p.*, e.title as exam_title FROM practice_attempts p
                   LEFT JOIN exams e ON e.id = p.exam_id WHERE 1=1`;
          const params = [];
          if (examId) { q += ' AND p.exam_id=?'; params.push(parseInt(examId, 10) || 1); }
          q += ' ORDER BY p.started_at DESC LIMIT 500';
          const { results } = await db.prepare(q).bind(...params).all();
          return json(results);
        }

        const practiceAttMatch = path.match(/^\/api\/admin\/practice\/attempts\/(\d+)$/);
        if (practiceAttMatch && method === 'GET') {
          await ensurePracticeSchema(db);
          const attempt = await db.prepare(`SELECT p.*, e.title as exam_title FROM practice_attempts p
            LEFT JOIN exams e ON e.id = p.exam_id WHERE p.id=?`).bind(practiceAttMatch[1]).first();
          if (!attempt) return err('محاولة المراجعة غير موجودة', 404);
          const questions = JSON.parse(attempt.questions_snapshot);
          const answers = JSON.parse(attempt.answers || '{}');
          const qMap = await loadFullQuestionMap(db, questions);
          const enriched = questions.map(q => {
            const fullQ = qMap.get(q.id);
            return {
              ...q,
              student_answer: answers[q.id] === undefined ? null : answers[q.id],
              is_correct: fullQ ? gradeAnswer(fullQ, answers[q.id]) === 1 : false,
              correct_answer: fullQ ? JSON.parse(fullQ.correct_answer) : null,
              explanation: fullQ ? fullQ.explanation : null,
            };
          });
          return json({ ...attempt, questions: enriched });
        }

        if (practiceAttMatch && method === 'DELETE') {
          await ensurePracticeSchema(db);
          const r = await db.prepare('DELETE FROM practice_attempts WHERE id=?').bind(practiceAttMatch[1]).run();
          if (!r.meta.changes) return err('محاولة المراجعة غير موجودة', 404);
          return json({ message: 'تم حذف محاولة المراجعة' });
        }

        if (path === '/api/admin/invites' && method === 'GET') {
          const { results } = await db.prepare(`
            SELECT i.id, i.username, i.exam_id, e.title as exam_title, i.created_at, i.claimed_at, u.id as user_id, u.full_name
            FROM student_invites i
            LEFT JOIN exams e ON e.id = i.exam_id
            LEFT JOIN users u ON u.username = i.username
            ORDER BY i.created_at DESC
          `).all();
          return json(results);
        }

        if (path === '/api/admin/invites' && method === 'POST') {
          let username = (body.username || '').trim();
          const examId = parseInt(body.exam_id || '1', 10) || 1;
          const reserved = new Set(['api', 'css', 'js', 'fonts', 'admin', 'admin-sa', 'login', 'exam']);
          if (username) {
            if (!/^[a-zA-Z0-9_-]{3,32}$/.test(username)) return err('اسم المستخدم يجب أن يحتوي على أحرف إنجليزية أو أرقام فقط (3 إلى 32 حرفاً)');
            if (reserved.has(username.toLowerCase())) return err('هذا الاسم محجوز للنظام، يرجى اختيار اسم آخر');
          } else {
            const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
            username = 'std_' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
          }
          if (await db.prepare('SELECT id FROM users WHERE username=?').bind(username).first()) {
            return err('اسم المستخدم هذا مسجل بالفعل لطالب آخر', 409);
          }
          try {
            const r = await db.prepare('INSERT INTO student_invites (username, exam_id, created_by) VALUES (?, ?, ?)').bind(username, examId, auth.user.id).run();
            return json({ id: r.meta.last_row_id, username, exam_id: examId, message: 'تم توليد رابط الطالب بنجاح' });
          } catch (e) {
            if (String(e.message).includes('UNIQUE')) return err('تم توليد رابط بهذا الاسم مسبقاً', 409);
            throw e;
          }
        }

        if (path === '/api/admin/invites/bulk' && method === 'POST') {
          const count = parseInt(body.count, 10);
          if (!count || count < 1 || count > 100) return err('يرجى إدخال عدد صحيح بين 1 و 100');
          const prefix = (body.prefix || 'std_').trim();
          if (!/^[a-zA-Z0-9_-]{1,20}$/.test(prefix)) return err('البادئة يجب أن تحتوي على أحرف إنجليزية أو أرقام فقط');
          const examId = parseInt(body.exam_id || '1', 10) || 1;

          const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
          const created = [];
          for (let i = 0; i < count; i++) {
            const slug = prefix + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
            const r = await db.prepare('INSERT OR IGNORE INTO student_invites (username, exam_id, created_by) VALUES (?, ?, ?)').bind(slug, examId, auth.user.id).run();
            if (r.meta.changes) created.push({ id: r.meta.last_row_id, username: slug, exam_id: examId });
          }
          return json({ invites: created, count: created.length, message: `تم توليد ${created.length} رابط بنجاح` });
        }

        if (path === '/api/admin/invites/bulk-delete' && method === 'POST') {
          const ids = (body.ids || []).map(Number).filter(n => Number.isInteger(n) && n > 0);
          if (!ids.length) return err('يرجى تحديد رابط واحد على الأقل للحذف');
          let deleted = 0;
          for (const id of ids) {
            const r = await db.prepare('DELETE FROM student_invites WHERE id=?').bind(id).run();
            deleted += r.meta.changes || 0;
          }
          return json({ deleted, message: `تم حذف ${deleted} رابط بنجاح` });
        }

        if (path === '/api/admin/invites/qr-sheet' && method === 'POST') {
          const items = body.items || [];
          if (!Array.isArray(items) || !items.length) return err('لا توجد روابط لتوليد رموز QR لها');
          const results = await Promise.all(items.map(async item => ({
            username: item.username,
            url: item.url,
            full_name: item.full_name || '',
            svg: await QRCode.toString(item.url, { type: 'svg', margin: 1, width: 160 }),
          })));
          return json({ items: results });
        }

        const invDelMatch = path.match(/^\/api\/admin\/invites\/(\d+)$/);
        if (invDelMatch && method === 'DELETE') {
          await db.prepare('DELETE FROM student_invites WHERE id=?').bind(invDelMatch[1]).run();
          return json({ message: 'تم حذف الرابط' });
        }
      }

      return err('المسار غير موجود', 404);
    } catch (e) {
      console.error(e);
      return err('خطأ داخلي في الخادم', 500);
    }
  },
};
