/**
 * Cloudflare Worker Entry Point for quizsys
 * Uses Cloudflare D1 (SQLite) + Static Assets + Web Crypto (JWT & PBKDF2)
 */

import QRCode from 'qrcode';
import bcrypt from 'bcryptjs';

const DEFAULT_SECRET = 'arabic_quiz_secret_2026';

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

async function selectQuestions(db, excludeIds = []) {
  const dist = [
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
      selected.push(...unseen, ...seen.slice(0, Math.max(0, n - unseen.length)));
      if (selected.length > 0) {
        // trim to exact count for this bucket
        const extra = (unseen.length + seen.slice(0, Math.max(0, n - unseen.length)).length) - n;
        if (extra > 0) selected.splice(selected.length - extra, extra);
      }
    }
  }

  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }
  return selected;
}

async function isRetryAllowedForUser(db, userId, exam) {
  const submitted = await db.prepare(
    "SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=1 AND status IN ('submitted','graded')"
  ).bind(userId).first();
  if ((submitted?.cnt || 0) >= 2) return false;
  const globalRetry = await db.prepare("SELECT value FROM exam_settings WHERE key='allow_retry_global'").first();
  return exam.allow_retry === 1 || (globalRetry && globalRetry.value === '1');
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
        const token = await signJwt({ id: user.id, username: user.username, full_name: user.full_name, role: user.role }, secret, expSec);
        return json({ token, user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role } });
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
        const user = await db.prepare('SELECT id, username, full_name, role, created_at FROM users WHERE id = ?').bind(auth.user.id).first();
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
        const r = await db.prepare("INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, 'student')")
          .bind(username, hash, fullName).run();
        await db.prepare("UPDATE student_invites SET claimed_at = datetime('now') WHERE id = ?").bind(invite.id).run();

        const user = { id: r.meta.last_row_id, username, full_name: fullName, role: 'student' };
        const token = await signJwt(user, secret, expSec);
        return json({ token, user, message: 'تم إنشاء الحساب بنجاح' });
      }

      const invGetMatch = path.match(/^\/api\/auth\/invite\/([^/]+)$/);
      if (invGetMatch && method === 'GET') {
        const username = decodeURIComponent(invGetMatch[1]).trim();
        const existingUser = await db.prepare('SELECT id, username, full_name, role, is_active FROM users WHERE username = ?').bind(username).first();
        if (existingUser) {
          if (existingUser.role !== 'student' || !existingUser.is_active) return json({ exists: false, error: 'الرابط غير صالح أو غير متاح' }, 404);
          return json({ exists: true, claimed: true, username: existingUser.username, full_name: existingUser.full_name });
        }
        const invite = await db.prepare('SELECT id, username FROM student_invites WHERE username = ?').bind(username).first();
        if (!invite) return json({ exists: false, error: 'رابط التسجيل غير صالح أو غير موجود' }, 404);
        return json({ exists: true, claimed: false, username: invite.username });
      }

      // ══ EXAM ROUTES ═══════════════════════════════════════════════════════
      if (path === '/api/exam/public-info' && method === 'GET') {
        const exam = await db.prepare('SELECT * FROM exams WHERE id=1 AND is_active=1').first();
        if (!exam) return err('الاختبار غير متاح حالياً', 404);
        const maint = await db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").first();
        return json({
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
        const exam = await db.prepare('SELECT * FROM exams WHERE id=1 AND is_active=1').first();
        if (!exam) return json({ status: 'unavailable' });
        const maint = await db.prepare("SELECT value FROM exam_settings WHERE key='maintenance_mode'").first();
        if (maint?.value === '1') return json({ status: 'maintenance' });

        const inProg = await db.prepare("SELECT id FROM attempts WHERE user_id=? AND exam_id=1 AND status='in_progress'").bind(auth.user.id).first();
        if (inProg) return json({ status: 'in_progress', attempt_id: inProg.id });

        const submitted = await db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=1 AND status IN ('submitted','graded')").bind(auth.user.id).first();
        if ((submitted?.cnt || 0) > 0) {
          const canRetry = await isRetryAllowedForUser(db, auth.user.id, exam);
          return json({ status: 'submitted', attempt_count: submitted.cnt, can_retry: canRetry });
        }
        return json({ status: 'ready' });
      }

      if (path === '/api/exam/info' && method === 'GET') {
        const auth = await authenticate(request, env);
        if (auth.error) return auth.error;
        const exam = await db.prepare('SELECT * FROM exams WHERE id=1 AND is_active=1').first();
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

        const exam = await db.prepare('SELECT * FROM exams WHERE id=1 AND is_active=1').first();
        if (!exam) return err('الاختبار غير متاح', 404);

        const existing = await db.prepare("SELECT * FROM attempts WHERE user_id=? AND exam_id=1 AND status='in_progress'").bind(auth.user.id).first();
        if (existing) {
          const { results: vRows } = await db.prepare('SELECT DISTINCT question_id FROM violations WHERE attempt_id=? AND penalized=1 AND question_id IS NOT NULL').bind(existing.id).all();
          return json({
            attempt_id: existing.id,
            questions: JSON.parse(existing.questions_snapshot),
            answers: JSON.parse(existing.answers || '{}'),
            violated_questions: vRows.map(r => r.question_id),
            resumed: true,
          });
        }

        const submitted = await db.prepare("SELECT COUNT(*) as cnt FROM attempts WHERE user_id=? AND exam_id=1 AND status IN ('submitted','graded')").bind(auth.user.id).first();
        if ((submitted?.cnt || 0) > 0 && !(await isRetryAllowedForUser(db, auth.user.id, exam))) {
          return err('لقد استنفدت المحاولات المتاحة للاختبار.', 403);
        }

        const { results: prevAttempts } = await db.prepare("SELECT questions_snapshot FROM attempts WHERE user_id=? AND exam_id=1 AND status IN ('submitted','graded')").bind(auth.user.id).all();
        const excludeIds = [];
        for (const a of prevAttempts) {
          try { JSON.parse(a.questions_snapshot).forEach(q => excludeIds.push(q.id)); } catch {}
        }

        const questions = await selectQuestions(db, excludeIds);
        const snapshot = questions.map(q => ({
          id: q.id, program: q.program, difficulty: q.difficulty, type: q.type,
          question_text: q.question_text, options: q.options ? JSON.parse(q.options) : null,
          image_path: q.image_path, points: q.points,
        }));

        const r = await db.prepare("INSERT INTO attempts (user_id, exam_id, attempt_number, questions_snapshot, answers) VALUES (?, 1, ?, ?, '{}')")
          .bind(auth.user.id, (submitted?.cnt || 0) + 1, JSON.stringify(snapshot)).run();

        return json({ attempt_id: r.meta.last_row_id, questions: snapshot, answers: {}, violated_questions: [], resumed: false });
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

        const exam = await db.prepare('SELECT * FROM exams WHERE id=1').first();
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

        const exam = await db.prepare('SELECT * FROM exams WHERE id=1').first();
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

        if (path === '/api/admin/invites' && method === 'GET') {
          const { results } = await db.prepare(`
            SELECT i.id, i.username, i.created_at, i.claimed_at, u.id as user_id, u.full_name
            FROM student_invites i LEFT JOIN users u ON u.username = i.username ORDER BY i.created_at DESC
          `).all();
          return json(results);
        }

        if (path === '/api/admin/invites' && method === 'POST') {
          let username = (body.username || '').trim();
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
            const r = await db.prepare('INSERT INTO student_invites (username, created_by) VALUES (?, ?)').bind(username, auth.user.id).run();
            return json({ id: r.meta.last_row_id, username, message: 'تم توليد رابط الطالب بنجاح' });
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

          const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
          const created = [];
          for (let i = 0; i < count; i++) {
            const slug = prefix + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
            const r = await db.prepare('INSERT OR IGNORE INTO student_invites (username, created_by) VALUES (?, ?)').bind(slug, auth.user.id).run();
            if (r.meta.changes) created.push({ id: r.meta.last_row_id, username: slug });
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
