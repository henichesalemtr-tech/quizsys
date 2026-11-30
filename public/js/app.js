/**
 * Arabic Microsoft Office Quiz — Frontend Application
 * نظام الاختبار الإلكتروني لمهارات Microsoft Office
 *
 * Pages: login → instructions → exam → result
 *        admin dashboard (admin role)
 */

'use strict';

// ══════════════════════════════════════════════════════════
// UTILITIES
// ══════════════════════════════════════════════════════════

const API = {
  base: '/api',
  token: null,

  setToken(t) { this.token = t; localStorage.setItem('quiz_token', t); },
  clearToken() { this.token = null; localStorage.removeItem('quiz_token'); localStorage.removeItem('quiz_user'); },
  loadToken() { this.token = localStorage.getItem('quiz_token'); },

  async request(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (this.token) opts.headers['Authorization'] = 'Bearer ' + this.token;
    if (body)       opts.body = JSON.stringify(body);

    const res = await fetch(this.base + path, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'خطأ في الخادم');
    return data;
  },

  get  (path)       { return this.request('GET',    path); },
  post (path, body) { return this.request('POST',   path, body); },
  patch(path, body) { return this.request('PATCH',  path, body); },
  del  (path)       { return this.request('DELETE', path); },
};

function el(id)  { return document.getElementById(id); }
function qs(sel) { return document.querySelector(sel); }

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  el(id).classList.add('active');
}

function openModal(id)  { el(id).classList.add('open'); }
function closeModal(id) { el(id).classList.remove('open'); }
window.closeModal = closeModal;

function toast(msg, type = 'default', duration = 3500) {
  const c = el('toast-container');
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  const icons = { success: '✅', danger: '❌', warning: '⚠️', default: 'ℹ️' };
  t.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, duration);
}

function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const PROGRAM_LABELS = { word: 'Microsoft Word', powerpoint: 'Microsoft PowerPoint', excel: 'Microsoft Excel' };
const PROGRAM_CLASSES = { word: 'program-word', powerpoint: 'program-powerpoint', excel: 'program-excel' };
const DIFFICULTY_LABELS = { easy: 'سهل', medium: 'متوسط', hard: 'متقدم' };
const TYPE_LABELS = {
  mcq: 'اختيار من متعدد', multi: 'اختيار متعدد', truefalse: 'صح أو خطأ',
  short: 'إجابة قصيرة', order: 'ترتيب', match: 'مطابقة', scenario: 'سيناريو',
};

// ══════════════════════════════════════════════════════════
// PROCTORING — Tab / Focus monitoring
// ══════════════════════════════════════════════════════════
const Proctor = {
  active: false,
  attemptId: null,
  currentQuestionId: null,
  blurTime: null,
  penalizedThisBlur: false,
  countdownInterval: null,
  violationTimeoutSec: 5,
  _boundVisibility: null,
  _boundBlur: null,
  _boundFocus: null,

  start(attemptId, questionId, timeoutSec) {
    this.stop();
    this.active = true;
    this.attemptId = attemptId;
    this.currentQuestionId = questionId;
    this.violationTimeoutSec = timeoutSec || 5;
    this.blurTime = null;
    this.penalizedThisBlur = false;

    this._boundVisibility = this._onVisibility.bind(this);
    this._boundBlur       = this._onBlur.bind(this);
    this._boundFocus      = this._onFocus.bind(this);

    document.addEventListener('visibilitychange', this._boundVisibility);
    window.addEventListener('blur', this._boundBlur);
    window.addEventListener('focus', this._boundFocus);
  },

  stop() {
    this.active = false;
    if (this._boundVisibility) document.removeEventListener('visibilitychange', this._boundVisibility);
    if (this._boundBlur)       window.removeEventListener('blur', this._boundBlur);
    if (this._boundFocus)      window.removeEventListener('focus', this._boundFocus);
    this.blurTime = null;
    this.penalizedThisBlur = false;
    this._hideOverlay();
  },

  updateQuestion(qId) {
    this.currentQuestionId = qId;
  },

  _onVisibility() {
    if (!this.active) return;
    if (document.hidden) this._startBlur();
    else this._endBlur();
  },

  _onBlur()  { if (this.active) this._startBlur(); },
  _onFocus() { if (this.active && !document.hidden) this._endBlur(); },

  _startBlur() {
    if (this.blurTime) return;
    this.blurTime = Date.now();
    this.penalizedThisBlur = false;
    this._showOverlay();
  },

  async _endBlur() {
    if (!this.blurTime) return;
    const duration = (Date.now() - this.blurTime) / 1000;
    const alreadyPenalized = this.penalizedThisBlur;
    this.blurTime = null;
    this.penalizedThisBlur = false;
    this._hideOverlay();

    if (!alreadyPenalized) {
      await this._recordViolation(duration);
    }
  },

  async _recordViolation(duration) {
    const qId = this.currentQuestionId;
    try {
      const res = await API.post('/violations/record', {
        attempt_id: this.attemptId,
        question_id: qId,
        violation_type: 'tab_switch',
        duration_seconds: duration,
      });

      const vcEl = el('violation-counter');
      const vcNum = el('violation-count');
      if (res.total_violations > 0) {
        vcEl.classList.add('has-violations');
        vcNum.textContent = res.total_violations;
      }

      if (res.penalized) {
        App.onQuestionViolated(qId, res.total_violations);
      }
    } catch {}
  },

  _showOverlay() {
    const overlay = el('violation-overlay');
    overlay.classList.add('show');
    el('violation-countdown').textContent = '0';
    clearInterval(this.countdownInterval);
    this.countdownInterval = setInterval(() => {
      if (!this.blurTime) return;
      const elapsed = (Date.now() - this.blurTime) / 1000;
      el('violation-countdown').textContent = Math.floor(elapsed);

      if (!this.penalizedThisBlur && elapsed >= this.violationTimeoutSec) {
        this.penalizedThisBlur = true;
        this._recordViolation(elapsed);
      }
    }, 250);
  },

  _hideOverlay() {
    el('violation-overlay').classList.remove('show');
    clearInterval(this.countdownInterval);
    this.countdownInterval = null;
  },
};

// ══════════════════════════════════════════════════════════
// TIMER
// ══════════════════════════════════════════════════════════
const Timer = {
  interval: null,
  remaining: 0,
  onExpire: null,

  start(minutes, onExpire) {
    this.remaining = minutes * 60;
    this.onExpire = onExpire;
    this._tick();
    this.interval = setInterval(() => this._tick(), 1000);
  },

  stop() { clearInterval(this.interval); },

  _tick() {
    this.remaining--;
    if (this.remaining <= 0) {
      this.stop();
      if (this.onExpire) this.onExpire();
      return;
    }
    const m = Math.floor(this.remaining / 60);
    const s = this.remaining % 60;
    const display = el('exam-timer');
    if (!display) return;
    display.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    display.className = 'timer-display';
    if (this.remaining < 300) display.className += ' warning';
    if (this.remaining < 60)  display.className += ' danger';
  },
};

// ══════════════════════════════════════════════════════════
// DRAG-AND-DROP for ordering questions
// ══════════════════════════════════════════════════════════
function enableDragSort(containerEl, onChange) {
  let dragging = null;

  containerEl.querySelectorAll('.order-item').forEach(item => {
    item.setAttribute('draggable', 'true');
    item.addEventListener('dragstart', e => { dragging = item; item.style.opacity = '.5'; });
    item.addEventListener('dragend',   e => { item.style.opacity = '1'; dragging = null; onChange(); });
    item.addEventListener('dragover',  e => {
      e.preventDefault();
      const rect = item.getBoundingClientRect();
      const mid  = rect.top + rect.height / 2;
      if (e.clientY < mid) containerEl.insertBefore(dragging, item);
      else containerEl.insertBefore(dragging, item.nextSibling);
    });
  });
}

// ══════════════════════════════════════════════════════════
// MAIN APP
// ══════════════════════════════════════════════════════════
const App = {
  user: null,
  examInfo: null,
  attemptId: null,
  questions: [],
  answers: {},
  violatedQuestions: new Set(),
  currentIndex: 0,
  inviteUsername: null,

  // ── Bootstrap ──────────────────────────────────────────
  async init() {
    API.loadToken();
    const stored = localStorage.getItem('quiz_user');
    if (stored) this.user = JSON.parse(stored);

    this._bindLogin();
    this._bindInviteRegister();
    this._bindInviteLogin();

    const slug = decodeURIComponent(window.location.pathname).replace(/^\/+|\/+$/g, '');

    // Dedicated Admin route: /admin-sa
    if (slug === 'admin-sa') {
      if (API.token && this.user && this.user.role === 'admin') {
        await this.routeAfterLogin();
      } else {
        showPage('page-login');
      }
      return;
    }

    // Root /: Landing page (or active student session)
    if (!slug) {
      if (API.token && this.user && this.user.role === 'student') {
        await this.routeAfterLogin();
      } else {
        await this._showLandingPage();
      }
      return;
    }

    // Student invite link: /<username>
    if (API.token && this.user && this.user.username === slug) {
      await this.routeAfterLogin();
    } else {
      await this._handleInvitePath(slug);
    }
  },

  async _showLandingPage() {
    showPage('page-landing');
    const navActions = el('landing-nav-actions');
    if (navActions) {
      if (API.token && this.user && this.user.role === 'admin') {
        navActions.innerHTML = `<a href="/admin-sa" class="btn btn-outline btn-sm">⚙️ لوحة التحكم</a>`;
      } else {
        navActions.innerHTML = '';
      }
    }

    try {
      const info = await API.get('/exam/public-info');
      document.title = info.title;
      el('landing-nav-title').textContent = info.title;
      el('landing-title').textContent = info.title;
      el('landing-q-count').textContent = info.total_questions;
      el('landing-points').textContent = info.total_points;
      el('landing-time').textContent = info.time_limit_minutes > 0 ? `${info.time_limit_minutes} د` : 'مفتوح';
      el('landing-timeout').textContent = `${info.violation_timeout_seconds} ثوانٍ`;

      const lines = (info.instructions || '').split('\n').map(l => l.trim()).filter(Boolean);
      const instrEl = el('landing-instructions');
      if (lines.length) {
        let html = '';
        let inList = false;
        for (const line of lines) {
          if (line.startsWith('•') || line.startsWith('-')) {
            if (!inList) { html += '<ul>'; inList = true; }
            html += `<li>${line.replace(/^[•\-]\s*/, '')}</li>`;
          } else {
            if (inList) { html += '</ul>'; inList = false; }
            html += `<p>${line}</p>`;
          }
        }
        if (inList) html += '</ul>';
        instrEl.innerHTML = html;
      } else {
        instrEl.innerHTML = '<p class="text-muted">لا توجد تعليمات إضافية حالياً.</p>';
      }
    } catch {
      el('landing-instructions').innerHTML = '<p class="text-muted">تعذر تحميل تفاصيل الاختبار حالياً.</p>';
    }
  },

  async _handleInvitePath(slug) {
    try {
      const info = await API.get('/auth/invite/' + encodeURIComponent(slug));
      this.inviteUsername = info.username;

      if (info.claimed) {
        el('inv-login-fullname').textContent = info.full_name || '';
        el('inv-login-error').classList.add('hidden');
        showPage('page-invite-login');
      } else {
        el('inv-reg-error').classList.add('hidden');
        showPage('page-invite-register');
      }
    } catch (err) {
      await this._showLandingPage();
      toast(err.message || 'رابط التسجيل غير صالح', 'danger', 5000);
    }
  },

  async routeAfterLogin() {
    if (this.user.role === 'admin') {
      showPage('page-admin');
      el('admin-user-name').textContent = this.user.full_name;
      Admin.init();
      return;
    }
    el('nav-user-name').textContent = this.user.full_name;
    el('exam-user-name').textContent = this.user.full_name;
    el('result-user-name').textContent = this.user.full_name;

    // Check student exam status without creating an attempt
    try {
      const check = await API.get('/exam/check');
      if (check.status === 'in_progress') {
        const existing = await API.post('/exam/start', {});
        if (existing.resumed) {
          toast('تم استئناف الاختبار من حيث توقفت', 'success');
          this.attemptId         = existing.attempt_id;
          this.questions         = existing.questions;
          this.answers           = existing.answers || {};
          this.violatedQuestions = new Set(existing.violated_questions || []);
          this.currentIndex      = 0;
          await this._loadExamInfoOnly();
          this._showExam();
          return;
        }
      } else if (check.status === 'submitted') {
        const attempts = await API.get('/exam/my-attempts');
        const last = attempts.find(a => a.status === 'submitted' || a.status === 'graded');
        if (last) {
          const res = await API.get(`/exam/result/${last.id}`);
          const correctCount = res.questions.filter(q => q.is_correct).length;
          this._showResult({
            score: res.score,
            total_possible: res.total_possible,
            correct_count: correctCount,
            wrong_count: res.questions.length - correctCount,
            violations: res.violations,
            can_retry: check.can_retry,
            questions: res.questions,
          });
          return;
        }
      }
    } catch {}

    // Show instructions page for student to read and click "بدء الاختبار"
    await this._loadInstructions();
    showPage('page-instructions');
  },

  // ── Login ──────────────────────────────────────────────
  _bindLogin() {
    el('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = el('inp-username').value.trim();
      const password = el('inp-password').value;
      const btn = el('btn-login');
      const errEl = el('login-error');

      btn.disabled = true;
      btn.textContent = 'جارٍ تسجيل الدخول...';
      errEl.classList.add('hidden');

      try {
        const res = await API.post('/auth/login', { username, password });
        API.setToken(res.token);
        this.user = res.user;
        localStorage.setItem('quiz_user', JSON.stringify(res.user));
        btn.disabled = false;
        btn.textContent = 'تسجيل الدخول';
        await this.routeAfterLogin();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        btn.disabled = false;
        btn.textContent = 'تسجيل الدخول';
      }
    });
  },

  _bindInviteRegister() {
    el('inv-reg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const first_name = el('inv-first-name').value.trim();
      const last_name  = el('inv-last-name').value.trim();
      const password   = el('inv-password').value;
      const btn   = el('btn-inv-reg');
      const errEl = el('inv-reg-error');

      btn.disabled = true;
      btn.textContent = 'جارٍ إنشاء الحساب...';
      errEl.classList.add('hidden');

      try {
        const res = await API.post(`/auth/invite/${encodeURIComponent(this.inviteUsername)}/register`, {
          first_name, last_name, password
        });
        API.setToken(res.token);
        this.user = res.user;
        localStorage.setItem('quiz_user', JSON.stringify(res.user));
        btn.disabled = false;
        btn.textContent = 'إرسال وإنشاء الحساب';
        toast('تم إنشاء حسابك بنجاح!', 'success');
        await this.routeAfterLogin();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        btn.disabled = false;
        btn.textContent = 'إرسال وإنشاء الحساب';
      }
    });
  },

  _bindInviteLogin() {
    el('inv-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = el('inv-login-password').value;
      const btn   = el('btn-inv-login');
      const errEl = el('inv-login-error');

      btn.disabled = true;
      btn.textContent = 'جارٍ الدخول...';
      errEl.classList.add('hidden');

      try {
        const res = await API.post('/auth/login', {
          username: this.inviteUsername, password
        });
        API.setToken(res.token);
        this.user = res.user;
        localStorage.setItem('quiz_user', JSON.stringify(res.user));
        btn.disabled = false;
        btn.textContent = 'دخول';
        await this.routeAfterLogin();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        btn.disabled = false;
        btn.textContent = 'دخول';
      }
    });
  },

  async _loadExamInfoOnly() {
    try {
      this.examInfo = await API.get('/exam/info');
      this._applyExamTitle(this.examInfo.title);
    } catch {}
  },

  _applyExamTitle(title) {
    if (!title) return;
    document.title = title;
    const examNavBrand = qs('#page-exam .navbar-brand span');
    if (examNavBrand) examNavBrand.textContent = title;
    const instrNavBrand = qs('#page-instructions .navbar-brand span');
    if (instrNavBrand) instrNavBrand.textContent = title;
  },

  // ── Instructions ───────────────────────────────────────
  async _loadInstructions() {
    const startBtn = el('btn-start-exam');
    startBtn.disabled = false;
    startBtn.textContent = '🚀 بدء الاختبار';
    startBtn.onclick = () => this.startExam();

    try {
      this.examInfo = await API.get('/exam/info');
      this._applyExamTitle(this.examInfo.title);
      const body = el('instructions-body');
      body.innerHTML = `
        <div class="instructions-section">
          <h3>📚 نطاق الاختبار</h3>
          <ul>
            <li>Microsoft Word — معالجة النصوص</li>
            <li>Microsoft PowerPoint — العروض التقديمية</li>
            <li>Microsoft Excel — الجداول الإلكترونية</li>
          </ul>
        </div>
        <div class="instructions-section">
          <h3>📊 تفاصيل الاختبار</h3>
          <ul>
            <li>عنوان الاختبار: <strong>${this.examInfo.title}</strong></li>
            <li>عدد الأسئلة: <strong>${this.examInfo.total_questions} سؤالاً</strong></li>
            <li>العلامة الإجمالية: <strong>${this.examInfo.total_points} نقطة</strong></li>
            ${this.examInfo.time_limit_minutes > 0 ? `<li>الحد الزمني: <strong>${this.examInfo.time_limit_minutes} دقيقة</strong></li>` : '<li>لا يوجد حد زمني محدد</li>'}
            <li>يرجى قراءة كل سؤال بعناية واختيار الإجابة المناسبة</li>
          </ul>
        </div>
      `;
      el('violation-timeout-text').textContent = this.examInfo.violation_timeout_seconds + ' ثوانٍ';
      if (this.examInfo.allow_retry) el('retry-section').style.display = 'block';
    } catch (e) {
      toast(e.message, 'danger');
      startBtn.disabled = true;
    }
  },

  // ── Start exam ─────────────────────────────────────────
  async startExam() {
    el('btn-start-exam').disabled = true;
    el('btn-start-exam').textContent = 'جارٍ بدء الاختبار...';
    try {
      const res = await API.post('/exam/start', {});
      this.attemptId         = res.attempt_id;
      this.questions         = res.questions;
      this.answers           = res.answers || {};
      this.violatedQuestions = new Set(res.violated_questions || []);
      this.currentIndex      = 0;
      this._showExam();
    } catch (e) {
      toast(e.message, 'danger');
      el('btn-start-exam').disabled = false;
      el('btn-start-exam').textContent = '🚀 بدء الاختبار';
    }
  },

  // ── Show exam ──────────────────────────────────────────
  _showExam() {
    showPage('page-exam');
    el('btn-submit-exam').disabled = false;
    const vcEl = el('violation-counter');
    const vcNum = el('violation-count');
    if (this.violatedQuestions.size > 0) {
      vcEl.classList.add('has-violations');
      vcNum.textContent = this.violatedQuestions.size;
    } else {
      vcEl.classList.remove('has-violations');
      vcNum.textContent = '0';
    }
    this._buildGrid();
    this._renderQuestion(this.currentIndex);
    Proctor.start(this.attemptId, this.questions[0]?.id, this.examInfo?.violation_timeout_seconds || 5);

    if (this.examInfo?.time_limit_minutes > 0) {
      Timer.start(this.examInfo.time_limit_minutes, () => {
        toast('انتهى وقت الاختبار! سيتم التسليم تلقائياً.', 'warning', 8000);
        setTimeout(() => this.submitExam(), 2000);
      });
    }
  },

  // ── Build question grid ────────────────────────────────
  _buildGrid() {
    const grid = el('q-grid');
    grid.innerHTML = '';
    this.questions.forEach((q, i) => {
      const btn = document.createElement('button');
      btn.className = 'q-grid-btn' + (i === 0 ? ' current' : '');
      btn.textContent = i + 1;
      btn.onclick = () => { this._saveCurrentAnswer(); this.currentIndex = i; this._renderQuestion(i); };
      btn.id = `qgrid-${i}`;
      grid.appendChild(btn);
    });
  },

  _updateGrid() {
    this.questions.forEach((q, i) => {
      const btn = el(`qgrid-${i}`);
      if (!btn) return;
      btn.className = 'q-grid-btn';
      if (this.violatedQuestions.has(q.id)) btn.classList.add('violated');
      if (i === this.currentIndex) btn.classList.add('current');
      else if (!this.violatedQuestions.has(q.id) && this.answers[q.id] !== undefined && this.answers[q.id] !== null && this.answers[q.id] !== '') btn.classList.add('answered');
    });

    const answered = Object.keys(this.answers).filter(k => this.answers[k] !== undefined && this.answers[k] !== '' && this.answers[k] !== null).length;
    el('answered-count').textContent = answered;
    el('exam-progress-bar').style.width = (answered / this.questions.length * 100) + '%';
    el('sidebar-progress').style.width  = (answered / this.questions.length * 100) + '%';
  },

  onQuestionViolated(qId, totalViolations) {
    this.violatedQuestions.add(qId);
    delete this.answers[qId];

    // Advance to the next non-violated question if available
    let nextIdx = -1;
    for (let i = this.currentIndex + 1; i < this.questions.length; i++) {
      if (!this.violatedQuestions.has(this.questions[i].id)) { nextIdx = i; break; }
    }
    if (nextIdx === -1) {
      for (let i = 0; i < this.currentIndex; i++) {
        if (!this.violatedQuestions.has(this.questions[i].id)) { nextIdx = i; break; }
      }
    }

    if (nextIdx !== -1) {
      this.currentIndex = nextIdx;
      toast(`تم تسجيل مخالفة (${totalViolations}) وإلغاء علامة السؤال! تم نقلك إلى السؤال التالي.`, 'danger', 6000);
    } else {
      toast(`تم تسجيل مخالفة (${totalViolations}) وإلغاء علامة السؤال!`, 'danger', 6000);
    }

    this._renderQuestion(this.currentIndex);
  },

  // ── Render question ────────────────────────────────────
  _renderQuestion(index) {
    const q = this.questions[index];
    if (!q) return;

    Proctor.updateQuestion(q.id);

    // Header
    el('q-number').textContent = `السؤال ${index + 1} / ${this.questions.length}`;
    el('q-program-badge').textContent = PROGRAM_LABELS[q.program] || q.program;
    el('q-program-badge').className = 'badge ' + (PROGRAM_CLASSES[q.program] || 'badge-gray');

    // Question text
    el('q-text').textContent = q.question_text;

    // Hide explanation
    const expEl = el('q-explanation');
    expEl.textContent = '';
    expEl.classList.remove('show');

    // Nav buttons
    el('btn-prev').style.display = index === 0 ? 'none' : '';
    el('btn-next').style.display = index === this.questions.length - 1 ? 'none' : '';
    el('btn-submit-exam').style.display = index === this.questions.length - 1 ? '' : 'none';

    // Render options (lock if violated)
    const container = el('q-options-container');
    container.innerHTML = '';
    const isLocked = this.violatedQuestions.has(q.id);
    if (isLocked) {
      const banner = document.createElement('div');
      banner.className = 'question-locked-banner';
      banner.innerHTML = '<span>🚫</span><span>تم إلغاء علامة هذا السؤال بسبب مغادرة صفحة الاختبار، ولا يمكن الإجابة عليه.</span>';
      container.appendChild(banner);
    }

    const optWrap = this._buildOptions(q, this.answers[q.id]);
    if (isLocked) {
      optWrap.classList.add('options-disabled');
      optWrap.querySelectorAll('input, select, button').forEach(el => { el.disabled = true; });
    }
    container.appendChild(optWrap);

    this._updateGrid();
  },

  // ── Build options UI ───────────────────────────────────
  _buildOptions(q, currentAnswer) {
    const wrap = document.createElement('div');

    if (q.type === 'mcq' || q.type === 'truefalse' || q.type === 'scenario') {
      const list = document.createElement('ul');
      list.className = 'options-list';
      const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
      q.options.forEach((opt, i) => {
        const li = document.createElement('li');
        li.className = 'option-item' + (currentAnswer === opt.id ? ' selected' : '');
        li.dataset.value = opt.id;
        li.innerHTML = `
          <div class="option-letter">${letters[i] || opt.id}</div>
          <div class="option-text">${opt.text}</div>
        `;
        li.onclick = () => {
          list.querySelectorAll('.option-item').forEach(x => x.classList.remove('selected'));
          li.classList.add('selected');
          this.answers[q.id] = opt.id;
          this._saveAnswerDebounced(q.id, opt.id);
          this._updateGrid();
        };
        list.appendChild(li);
      });
      wrap.appendChild(list);
    }

    else if (q.type === 'multi') {
      const list = document.createElement('ul');
      list.className = 'options-list';
      const selectedArr = Array.isArray(currentAnswer) ? currentAnswer : [];
      const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
      q.options.forEach((opt, i) => {
        const li = document.createElement('li');
        li.className = 'option-item' + (selectedArr.includes(opt.id) ? ' selected' : '');
        li.dataset.value = opt.id;
        li.innerHTML = `
          <div class="option-letter" style="border-radius:4px">${letters[i] || opt.id}</div>
          <div class="option-text">${opt.text}</div>
        `;
        li.onclick = () => {
          li.classList.toggle('selected');
          const sel = [...list.querySelectorAll('.option-item.selected')].map(x => x.dataset.value);
          this.answers[q.id] = sel;
          this._saveAnswerDebounced(q.id, sel);
          this._updateGrid();
        };
        list.appendChild(li);
      });
      wrap.innerHTML = '<p class="text-muted mb-2" style="font-size:.85rem">اختر جميع الإجابات الصحيحة (قد تكون أكثر من إجابة)</p>';
      wrap.appendChild(list);
    }

    else if (q.type === 'short') {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'short-answer-input';
      inp.placeholder = 'اكتب إجابتك هنا...';
      inp.value = currentAnswer || '';
      inp.addEventListener('input', () => {
        this.answers[q.id] = inp.value;
        this._saveAnswerDebounced(q.id, inp.value);
        this._updateGrid();
      });
      wrap.appendChild(inp);
    }

    else if (q.type === 'order') {
      const list = document.createElement('div');
      list.className = 'order-list';
      const orderedIds = Array.isArray(currentAnswer) ? currentAnswer : q.options.map(o => o.id);
      const orderedOpts = orderedIds.map(id => q.options.find(o => o.id === id)).filter(Boolean);
      // Add any missing options at end
      q.options.forEach(o => { if (!orderedOpts.find(x => x.id === o.id)) orderedOpts.push(o); });

      wrap.innerHTML = '<p class="text-muted mb-2" style="font-size:.85rem">اسحب العناصر لترتيبها بشكل صحيح</p>';

      orderedOpts.forEach(opt => {
        const item = document.createElement('div');
        item.className = 'order-item';
        item.dataset.id = opt.id;
        item.innerHTML = `<span class="drag-handle">⠿</span><span>${opt.text}</span>`;
        list.appendChild(item);
      });

      wrap.appendChild(list);

      enableDragSort(list, () => {
        const ids = [...list.querySelectorAll('.order-item')].map(x => x.dataset.id);
        this.answers[q.id] = ids;
        this._saveAnswerDebounced(q.id, ids);
        this._updateGrid();
      });
    }

    else if (q.type === 'match') {
      const data = typeof q.options === 'string' ? JSON.parse(q.options) : q.options;
      const { items, matches } = data;
      const currentMatch = currentAnswer || {};

      wrap.innerHTML = '<p class="text-muted mb-2" style="font-size:.85rem">طابق كل عنصر في العمود الأيمن مع ما يناسبه في العمود الأيسر</p>';

      const container = document.createElement('div');
      container.className = 'match-container';

      items.forEach(item => {
        const row = document.createElement('div');
        row.className = 'match-row';
        const leftDiv = document.createElement('div');
        leftDiv.className = 'match-item';
        leftDiv.textContent = item.text;

        const arrow = document.createElement('span');
        arrow.textContent = '←';
        arrow.style.color = 'var(--gray-400)';

        const sel = document.createElement('select');
        sel.className = 'match-select';
        sel.innerHTML = '<option value="">-- اختر --</option>' +
          matches.map(m => `<option value="${m.id}" ${currentMatch[item.id] === m.id ? 'selected' : ''}>${m.text}</option>`).join('');

        sel.addEventListener('change', () => {
          if (!this.answers[q.id] || typeof this.answers[q.id] !== 'object') this.answers[q.id] = {};
          this.answers[q.id][item.id] = sel.value;
          this._saveAnswerDebounced(q.id, this.answers[q.id]);
          this._updateGrid();
        });

        row.appendChild(leftDiv);
        row.appendChild(arrow);
        row.appendChild(sel);
        container.appendChild(row);
      });

      wrap.appendChild(container);
    }

    return wrap;
  },

  // ── Save answer (debounced) ────────────────────────────
  _saveTimer: null,
  _saveAnswerDebounced(qId, answer) {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._saveAnswer(qId, answer), 600);
  },

  async _saveAnswer(qId, answer) {
    try {
      await API.patch('/exam/answer', { attempt_id: this.attemptId, question_id: qId, answer });
    } catch {}
  },

  _saveCurrentAnswer() {
    const q = this.questions[this.currentIndex];
    if (q && this.answers[q.id] !== undefined) {
      this._saveAnswer(q.id, this.answers[q.id]);
    }
  },

  // ── Navigation ─────────────────────────────────────────
  prevQuestion() {
    this._saveCurrentAnswer();
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this._renderQuestion(this.currentIndex);
    }
  },

  nextQuestion() {
    this._saveCurrentAnswer();
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      this._renderQuestion(this.currentIndex);
    }
  },

  // ── Submit ─────────────────────────────────────────────
  confirmSubmit() {
    this._saveCurrentAnswer();
    const unanswered = this.questions.filter(q =>
      this.answers[q.id] === undefined || this.answers[q.id] === null || this.answers[q.id] === ''
    ).length;

    const warnEl = el('unanswered-warning');
    if (unanswered > 0) {
      warnEl.textContent = `تنبيه: لم تُجب على ${unanswered} سؤال. ستُحتسب الأسئلة غير المجابة كإجابات خاطئة.`;
      warnEl.style.display = 'block';
    } else {
      warnEl.style.display = 'none';
    }
    openModal('modal-submit');
  },

  async submitExam() {
    closeModal('modal-submit');
    Proctor.stop();
    Timer.stop();

    el('btn-submit-exam').disabled = true;

    try {
      clearTimeout(this._saveTimer);
      const result = await API.post('/exam/submit', {
        attempt_id: this.attemptId,
        answers: this.answers,
      });
      this._showResult(result);
    } catch (e) {
      toast(e.message, 'danger');
      el('btn-submit-exam').disabled = false;
    }
  },

  // ── Show result ────────────────────────────────────────
  _showResult(result) {
    showPage('page-result');

    const score = result.score;
    const total = result.total_possible;

    el('result-score-num').textContent = score;
    el('res-correct').textContent   = result.correct_count;
    el('res-wrong').textContent     = result.wrong_count;
    el('res-violations').textContent = result.violations;

    // Grade
    let gradeLabel = 'ضعيف';
    if (score >= 18) gradeLabel = 'ممتاز';
    else if (score >= 15) gradeLabel = 'جيد جداً';
    else if (score >= 12) gradeLabel = 'جيد';
    else if (score >= 10) gradeLabel = 'مقبول';
    el('res-grade').textContent = gradeLabel;

    // Circle color
    const circle = el('result-circle');
    circle.className = 'result-score-circle';
    if (score >= 15) circle.classList.add('excellent');
    else if (score < 10) circle.classList.add('poor');
    else circle.classList.add('good');

    // Status message
    el('result-status-msg').textContent = '✅ انتهى الاختبار بنجاح';
    el('result-user-name').textContent = this.user?.full_name || '';

    // علامتك النهائية (avoid duplicate on retry)
    const oldFinal = el('result-final-line');
    if (oldFinal) oldFinal.remove();
    el('result-hero').querySelector('h2').insertAdjacentHTML('afterend',
      `<p id="result-final-line" class="text-muted mt-1">علامتك النهائية: <strong style="color:var(--primary);font-size:1.1rem">${score} / ${total}</strong></p>`
    );

    // Retry
    el('retry-section-result').style.display = result.can_retry ? 'block' : 'none';

    // Questions review
    if (result.questions && result.questions.some(q => q.correct_answer !== undefined)) {
      el('result-review-section').style.display = 'block';
      this._renderResultReview(result.questions);
    }
  },

  _renderResultReview(questions) {
    const container = el('result-questions-list');
    container.innerHTML = '';
    const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

    questions.forEach((q, i) => {
      const card = document.createElement('div');
      card.className = 'card mb-3';
      card.style.marginBottom = '1rem';

      let optionsHTML = '';
      if (q.options && Array.isArray(q.options)) {
        optionsHTML = '<ul class="options-list mt-2">' +
          q.options.map((opt, idx) => {
            const isCorrect = Array.isArray(q.correct_answer) ? q.correct_answer.includes(opt.id) : q.correct_answer === opt.id;
            const isStudent = Array.isArray(q.student_answer) ? q.student_answer.includes(opt.id) : q.student_answer === opt.id;
            let cls = '';
            if (isCorrect) cls = ' correct';
            else if (isStudent && !isCorrect) cls = ' wrong';
            return `<li class="option-item${cls}">
              <div class="option-letter">${letters[idx] || opt.id}</div>
              <div class="option-text">${opt.text}${isCorrect ? ' ✅' : ''}${isStudent && !isCorrect ? ' ❌' : ''}</div>
            </li>`;
          }).join('') +
          '</ul>';
      }

      card.innerHTML = `
        <div style="display:flex;align-items:center;gap:.5rem;margin-bottom:.75rem">
          <span class="badge badge-gray">سؤال ${i + 1}</span>
          <span class="badge ${PROGRAM_CLASSES[q.program]}">${PROGRAM_LABELS[q.program]}</span>
          <span class="badge ${q.is_correct ? 'badge-success' : 'badge-danger'}">${q.is_correct ? '✅ صحيح' : '❌ خطأ'}</span>
        </div>
        <p class="question-text" style="font-size:1rem">${q.question_text}</p>
        ${optionsHTML}
        ${q.explanation ? `<div class="explanation-box show">💡 <strong>التفسير:</strong> ${q.explanation}</div>` : ''}
      `;
      container.appendChild(card);
    });
  },

  confirmRetry() { openModal('modal-retry'); },

  async startRetry() {
    closeModal('modal-retry');
    this.answers = {};
    this.violatedQuestions = new Set();
    this.currentIndex = 0;
    try {
      const res = await API.post('/exam/start', {});
      this.attemptId = res.attempt_id;
      this.questions = res.questions;
      this.answers   = res.answers || {};
      this.violatedQuestions = new Set(res.violated_questions || []);
      this._showExam();
    } catch (e) {
      toast(e.message, 'danger');
    }
  },

  // ── Logout ─────────────────────────────────────────────
  logout() {
    Proctor.stop();
    Timer.stop();
    API.clearToken();
    this.user = null;
    this.attemptId = null;
    this.questions = [];
    this.answers = {};
    this.violatedQuestions = new Set();
    el('login-form').reset();
    el('inv-login-form').reset();
    const slug = decodeURIComponent(window.location.pathname).replace(/^\/+|\/+$/g, '');
    if (slug === 'admin-sa') {
      showPage('page-login');
    } else if (slug) {
      this._handleInvitePath(slug);
    } else {
      this._showLandingPage();
    }
  },
};

// ══════════════════════════════════════════════════════════
// ADMIN DASHBOARD
// ══════════════════════════════════════════════════════════
const Admin = {
  currentPanel: 'dashboard',

  init() {
    el('admin-user-name').textContent = App.user?.full_name || 'مدير النظام';
    this.loadStats();
  },

  switchPanel(panel) {
    this.currentPanel = panel;
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.admin-nav-item').forEach(n => n.classList.remove('active'));
    el(`panel-${panel}`).classList.add('active');
    document.querySelector(`[data-panel="${panel}"]`).classList.add('active');

    const loaders = {
      dashboard:  () => this.loadStats(),
      students:   () => this.loadStudents(),
      attempts:   () => this.loadAttempts(),
      questions:  () => this.loadQuestions(),
      violations: () => this.loadViolations(),
      settings:   () => this.loadSettings(),
    };
    if (loaders[panel]) loaders[panel]();
  },

  // ── Stats ──────────────────────────────────────────────
  async loadStats() {
    try {
      const data = await API.get('/admin/stats');
      el('admin-stats-grid').innerHTML = `
        <div class="stat-card">
          <div class="stat-icon" style="background:#eff6ff;color:var(--primary)">👥</div>
          <div class="stat-info"><div class="value">${data.totalStudents}</div><div class="label">طالب مسجّل</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#d1fae5;color:var(--success)">✅</div>
          <div class="stat-info"><div class="value">${data.submitted}</div><div class="label">اختبار مُسلَّم</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fce7f3;color:#9d174d">⏳</div>
          <div class="stat-info"><div class="value">${data.inProgress}</div><div class="label">قيد التقدم</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fef3c7;color:var(--warning)">📊</div>
          <div class="stat-info"><div class="value">${data.avgScore || 0}</div><div class="label">متوسط العلامة</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#fde8e8;color:var(--danger)">🚨</div>
          <div class="stat-info"><div class="value">${data.totalViolations || 0}</div><div class="label">مخالفة مسجّلة</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:#eff6ff;color:var(--primary)">🗂️</div>
          <div class="stat-info"><div class="value">${data.questionsCount}</div><div class="label">سؤال في البنك</div></div>
        </div>
      `;

      // Grade distribution table
      let distHTML = '<div class="table-wrap"><table><thead><tr><th>مستوى الدرجة</th><th>عدد الطلبة</th></tr></thead><tbody>';
      if (data.distribution && data.distribution.length) {
        data.distribution.forEach(r => {
          distHTML += `<tr><td>${r.grade_label}</td><td><strong>${r.count}</strong></td></tr>`;
        });
      } else {
        distHTML += '<tr><td colspan="2" class="text-muted text-center">لا توجد بيانات بعد</td></tr>';
      }
      distHTML += '</tbody></table></div>';
      el('grade-distribution').innerHTML = distHTML;
    } catch (e) {
      toast(e.message, 'danger');
    }
  },

  // ── Students ───────────────────────────────────────────
  _invitesCache: [],
  _lastBulkInvites: [],

  async loadStudents() {
    this.loadInvites();
    const selAll = el('select-all-students');
    if (selAll) selAll.checked = false;
    el('btn-bulk-delete-students')?.classList.add('hidden');
    try {
      const students = await API.get('/admin/students');
      const tbody = el('students-tbody');
      if (!students.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-muted text-center" style="padding:2rem">لا يوجد طلبة مسجّلون بعد</td></tr>';
        return;
      }
      tbody.innerHTML = students.map((s, i) => `
        <tr>
          <td><input type="checkbox" class="student-chk" value="${s.id}" onchange="Admin.updateBulkStudentBtn()"></td>
          <td>${i + 1}</td>
          <td><strong>${s.full_name}</strong></td>
          <td><code>${s.username}</code></td>
          <td>${s.attempt_count || 0}</td>
          <td>${s.best_score !== null ? s.best_score + ' / 20' : '—'}</td>
          <td><span class="badge ${s.is_active ? 'badge-success' : 'badge-danger'}">${s.is_active ? 'نشط' : 'معطّل'}</span></td>
          <td>
            <button class="btn btn-ghost btn-sm" onclick="Admin.toggleStudent(${s.id}, ${s.is_active})">
              ${s.is_active ? 'تعطيل' : 'تفعيل'}
            </button>
            <button class="btn btn-danger btn-sm" onclick="Admin.deleteStudent(${s.id}, '${s.full_name.replace(/'/g, "\\'")}')">حذف</button>
          </td>
        </tr>
      `).join('');
    } catch (e) {
      toast(e.message, 'danger');
    }
  },

  toggleAllStudents(checked) {
    document.querySelectorAll('.student-chk').forEach(c => { c.checked = checked; });
    this.updateBulkStudentBtn();
  },

  updateBulkStudentBtn() {
    const count = document.querySelectorAll('.student-chk:checked').length;
    const btn = el('btn-bulk-delete-students');
    if (!btn) return;
    if (count > 0) {
      btn.textContent = `🗑️ حذف المحدد (${count})`;
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  },

  async bulkDeleteStudents() {
    const ids = [...document.querySelectorAll('.student-chk:checked')].map(c => Number(c.value));
    if (!ids.length) return;
    if (!confirm(`هل أنت متأكد من حذف ${ids.length} طالب؟ سيتم حذف جميع محاولاتهم ومخالفاتهم أيضاً.`)) return;
    try {
      const res = await API.post('/admin/students/bulk-delete', { ids });
      toast(res.message, 'success');
      this.loadStudents();
    } catch (e) { toast(e.message, 'danger'); }
  },

  async loadInvites() {
    const selAll = el('select-all-invites');
    if (selAll) selAll.checked = false;
    el('btn-bulk-delete-invites')?.classList.add('hidden');
    try {
      const invites = await API.get('/admin/invites');
      this._invitesCache = invites;
      const tbody = el('invites-tbody');
      if (!tbody) return;
      if (!invites.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-muted text-center" style="padding:1.5rem">لم يتم توليد أي روابط بعد</td></tr>';
        return;
      }
      const origin = window.location.origin;
      tbody.innerHTML = invites.map((inv, i) => {
        const url = `${origin}/${inv.username}`;
        const claimed = Boolean(inv.user_id || inv.claimed_at);
        return `
          <tr>
            <td><input type="checkbox" class="invite-chk" value="${inv.id}" onchange="Admin.updateBulkInviteBtn()"></td>
            <td>${i + 1}</td>
            <td><code dir="ltr">${inv.username}</code></td>
            <td><code dir="ltr">${url}</code></td>
            <td><span class="badge ${claimed ? 'badge-success' : 'badge-warning'}">${claimed ? 'تم التسجيل' : 'بانتظار التسجيل'}</span></td>
            <td>${inv.full_name || '—'}</td>
            <td>
              <button class="btn btn-outline btn-sm" onclick="Admin.copyInviteUrl('${url}')">نسخ</button>
              <button class="btn btn-danger btn-sm" onclick="Admin.deleteInvite(${inv.id})">حذف</button>
            </td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      toast(e.message, 'danger');
    }
  },

  toggleAllInvites(checked) {
    document.querySelectorAll('.invite-chk').forEach(c => { c.checked = checked; });
    this.updateBulkInviteBtn();
  },

  updateBulkInviteBtn() {
    const count = document.querySelectorAll('.invite-chk:checked').length;
    const btn = el('btn-bulk-delete-invites');
    if (!btn) return;
    if (count > 0) {
      btn.textContent = `🗑️ حذف المحدد (${count})`;
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  },

  async bulkDeleteInvites() {
    const ids = [...document.querySelectorAll('.invite-chk:checked')].map(c => Number(c.value));
    if (!ids.length) return;
    if (!confirm(`هل أنت متأكد من حذف ${ids.length} رابط؟`)) return;
    try {
      const res = await API.post('/admin/invites/bulk-delete', { ids });
      toast(res.message, 'success');
      this.loadInvites();
    } catch (e) { toast(e.message, 'danger'); }
  },

  showBulkInvite() {
    el('bulk-invite-error').classList.add('hidden');
    el('bulk-invite-success').classList.add('hidden');
    el('bulk-invite-count').value = 20;
    el('bulk-invite-prefix').value = 'std_';
    this._lastBulkInvites = [];
    openModal('modal-bulk-invite');
  },

  async generateBulkInvites() {
    const count = parseInt(el('bulk-invite-count').value, 10);
    const prefix = el('bulk-invite-prefix').value.trim();
    const errEl = el('bulk-invite-error');
    errEl.classList.add('hidden');

    try {
      const res = await API.post('/admin/invites/bulk', { count, prefix });
      const origin = window.location.origin;
      this._lastBulkInvites = res.invites.map(inv => ({
        username: inv.username,
        url: `${origin}/${inv.username}`,
        full_name: '',
      }));
      el('bulk-invite-msg').textContent = res.message;
      el('bulk-invite-success').classList.remove('hidden');
      toast(res.message, 'success');
      this.loadInvites();
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('hidden');
    }
  },

  printLastBulkQRs() {
    if (this._lastBulkInvites.length) {
      this.printInviteQRs(this._lastBulkInvites);
    }
  },

  async printInviteQRs(customItems) {
    const origin = window.location.origin;
    let items = customItems;

    if (!items) {
      const checkedIds = new Set([...document.querySelectorAll('.invite-chk:checked')].map(c => Number(c.value)));
      const source = checkedIds.size > 0
        ? this._invitesCache.filter(inv => checkedIds.has(inv.id))
        : this._invitesCache;
      items = source.map(inv => ({
        username: inv.username,
        url: `${origin}/${inv.username}`,
        full_name: inv.full_name || '',
      }));
    }

    if (!items.length) {
      toast('لا توجد روابط لطباعتها', 'warning');
      return;
    }

    try {
      const res = await API.post('/admin/invites/qr-sheet', { items });
      const win = window.open('', '_blank');
      if (!win) {
        toast('يرجى السماح بفتح النوافذ المنبثقة للطباعة', 'warning');
        return;
      }

      const cardsHtml = res.items.map((item, idx) => `
        <div class="qr-card">
          <div class="qr-num">#${idx + 1}</div>
          <div class="qr-svg">${item.svg}</div>
          <div class="qr-url" dir="ltr">${item.url}</div>
          <div class="qr-meta">${item.full_name ? `الطالب: ${item.full_name}` : 'الاسم واللقب: ................................'}</div>
        </div>
      `).join('');

      win.document.write(`<!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>طباعة رموز QR — روابط الطلبة</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap');
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: 'IBM Plex Sans Arabic', sans-serif; padding: 20px; background: #f9fafb; color: #111827; }
            .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 12px; border-bottom: 1px solid #e5e7eb; }
            .btn-print { background: #1a56db; color: #fff; border: none; padding: 10px 22px; border-radius: 8px; font-family: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
            .qr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
            .qr-card { background: #fff; border: 1.5px dashed #9ca3af; border-radius: 12px; padding: 14px; text-align: center; break-inside: avoid; page-break-inside: avoid; }
            .qr-num { font-size: 12px; color: #6b7280; margin-bottom: 4px; }
            .qr-svg svg { width: 140px; height: 140px; display: block; margin: 0 auto 8px; }
            .qr-url { font-family: monospace; font-size: 12px; color: #1a56db; word-break: break-all; margin-bottom: 8px; }
            .qr-meta { font-size: 12px; color: #374151; border-top: 1px solid #f3f4f6; padding-top: 6px; }
            @media print {
              body { background: #fff; padding: 0; }
              .toolbar { display: none; }
              .qr-grid { gap: 10px; }
            }
          </style>
        </head>
        <body>
          <div class="toolbar">
            <h2>🔗 بطاقات دخول الطلبة (QR Codes) — عدد البطاقات: ${res.items.length}</h2>
            <button class="btn-print" onclick="window.print()">🖨️ طباعة الآن</button>
          </div>
          <div class="qr-grid">${cardsHtml}</div>
        </body>
        </html>`);
      win.document.close();
    } catch (e) {
      toast(e.message, 'danger');
    }
  },

  showGenerateInvite() {
    el('invite-custom-username').value = '';
    el('generate-invite-error').classList.add('hidden');
    el('generated-invite-box').classList.add('hidden');
    el('invite-preview-url').textContent = window.location.origin + '/xyzstudent01';
    el('invite-custom-username').oninput = (e) => {
      const val = e.target.value.trim() || 'xyzstudent01';
      el('invite-preview-url').textContent = window.location.origin + '/' + val;
    };
    openModal('modal-generate-invite');
  },

  async generateInvite() {
    const username = el('invite-custom-username').value.trim();
    const errEl = el('generate-invite-error');
    errEl.classList.add('hidden');

    try {
      const res = await API.post('/admin/invites', { username });
      const url = `${window.location.origin}/${res.username}`;
      el('generated-invite-url').value = url;
      el('generated-invite-box').classList.remove('hidden');
      toast('تم توليد الرابط بنجاح', 'success');
      this.loadInvites();
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('hidden');
    }
  },

  copyInviteUrl(url) {
    const target = url || el('generated-invite-url').value;
    navigator.clipboard.writeText(target).then(() => {
      toast('تم نسخ الرابط إلى الحافظة', 'success');
    }).catch(() => {
      toast('تعذر النسخ التلقائي، يرجى النسخ يدوياً', 'warning');
    });
  },

  async deleteInvite(id) {
    if (!confirm('هل تريد حذف هذا الرابط؟')) return;
    try {
      await API.del(`/admin/invites/${id}`);
      toast('تم حذف الرابط', 'success');
      this.loadInvites();
    } catch (e) { toast(e.message, 'danger'); }
  },

  showAddStudent() { openModal('modal-add-student'); },

  async addStudent() {
    const name = el('new-student-name').value.trim();
    const user = el('new-student-username').value.trim();
    const pass = el('new-student-password').value;
    const errEl = el('add-student-error');

    if (!name || !user || !pass) {
      errEl.textContent = 'جميع الحقول مطلوبة';
      errEl.classList.remove('hidden');
      return;
    }

    try {
      await API.post('/auth/register', { full_name: name, username: user, password: pass, role: 'student' });
      closeModal('modal-add-student');
      toast('تم إضافة الطالب بنجاح', 'success');
      el('new-student-name').value = '';
      el('new-student-username').value = '';
      el('new-student-password').value = '';
      errEl.classList.add('hidden');
      this.loadStudents();
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('hidden');
    }
  },

  async toggleStudent(id, isActive) {
    try {
      await API.patch(`/admin/students/${id}`, { is_active: !isActive });
      toast('تم تحديث حالة الطالب', 'success');
      this.loadStudents();
    } catch (e) { toast(e.message, 'danger'); }
  },

  async deleteStudent(id, name) {
    if (!confirm(`هل أنت متأكد من حذف الطالب "${name}"؟`)) return;
    try {
      await API.del(`/admin/students/${id}`);
      toast('تم حذف الطالب', 'success');
      this.loadStudents();
    } catch (e) { toast(e.message, 'danger'); }
  },

  // ── Attempts ───────────────────────────────────────────
  async loadAttempts() {
    try {
      const attempts = await API.get('/admin/attempts');
      const tbody = el('attempts-tbody');
      if (!attempts.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-muted text-center" style="padding:2rem">لا توجد محاولات بعد</td></tr>';
        return;
      }
      tbody.innerHTML = attempts.map((a, i) => `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${a.full_name}</strong><br><small class="text-muted">${a.username}</small></td>
          <td>${a.attempt_number}</td>
          <td>${a.status === 'submitted' || a.status === 'graded' ? `<strong>${a.score} / ${a.total_possible}</strong>` : '—'}</td>
          <td>${a.violations > 0 ? `<span class="badge badge-danger">${a.violations}</span>` : '<span class="badge badge-success">0</span>'}</td>
          <td>${this._statusBadge(a.status)}</td>
          <td>${formatDate(a.submitted_at)}</td>
          <td>
            <button class="btn btn-outline btn-sm" onclick="Admin.viewAttempt(${a.id})">عرض</button>
            ${a.status === 'submitted' ? `<button class="btn btn-ghost btn-sm" onclick="Admin.resetAttempt(${a.id})">إعادة</button>` : ''}
          </td>
        </tr>
      `).join('');
    } catch (e) { toast(e.message, 'danger'); }
  },

  _statusBadge(s) {
    const map = {
      in_progress: '<span class="badge badge-warning">جارٍ</span>',
      submitted:   '<span class="badge badge-success">مُسلَّم</span>',
      graded:      '<span class="badge badge-primary">مُصحَّح</span>',
      cancelled:   '<span class="badge badge-gray">ملغى</span>',
    };
    return map[s] || `<span class="badge badge-gray">${s}</span>`;
  },

  async viewAttempt(id) {
    try {
      const data = await API.get(`/admin/attempts/${id}`);
      const body = el('attempt-detail-body');
      body.innerHTML = `
        <div class="result-stats" style="margin-bottom:1rem">
          <div class="stat-box"><div class="stat-num">${data.score}</div><div class="stat-label">العلامة</div></div>
          <div class="stat-box"><div class="stat-num">${data.violations}</div><div class="stat-label">المخالفات</div></div>
          <div class="stat-box"><div class="stat-num">${data.attempt_number}</div><div class="stat-label">رقم المحاولة</div></div>
        </div>
        <p><strong>الطالب:</strong> ${data.full_name} (${data.username})</p>
        <p><strong>بدأ في:</strong> ${formatDate(data.started_at)}</p>
        <p><strong>سُلِّم في:</strong> ${formatDate(data.submitted_at)}</p>
        <hr style="margin:1rem 0;border-color:var(--gray-100)">
        ${data.violations && data.violations.length ? `
          <h4 style="margin-bottom:.5rem">سجل المخالفات</h4>
          <div class="table-wrap">
          <table>
            <thead><tr><th>النوع</th><th>المدة (ثانية)</th><th>عقوبة</th><th>الوقت</th></tr></thead>
            <tbody>
              ${data.violations.map(v => `
                <tr>
                  <td>${v.violation_type}</td>
                  <td>${v.duration_seconds?.toFixed(1) || '—'}</td>
                  <td>${v.penalized ? '<span class="badge badge-danger">نعم</span>' : '<span class="badge badge-success">لا</span>'}</td>
                  <td>${formatDate(v.recorded_at)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          </div>
        ` : '<p class="text-muted">لا توجد مخالفات مسجّلة</p>'}
      `;
      openModal('modal-attempt-detail');
    } catch (e) { toast(e.message, 'danger'); }
  },

  async resetAttempt(id) {
    if (!confirm('هل تريد إلغاء هذه المحاولة والسماح للطالب بإعادة الاختبار؟')) return;
    try {
      await API.patch(`/admin/attempts/${id}/reset`, {});
      toast('تم إلغاء المحاولة. يمكن للطالب الآن إعادة الاختبار.', 'success');
      this.loadAttempts();
    } catch (e) { toast(e.message, 'danger'); }
  },

  exportCSV() {
    fetch('/api/admin/export', {
      headers: { Authorization: 'Bearer ' + API.token }
    })
      .then(res => {
        if (!res.ok) throw new Error('تعذر تصدير النتائج');
        return res.blob();
      })
      .then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'نتائج_الاختبار.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      })
      .catch(e => toast(e.message, 'danger'));
    return false;
  },

  // ── Questions ──────────────────────────────────────────
  async loadQuestions() {
    const program = el('q-filter-program').value;
    const diff    = el('q-filter-diff').value;
    const type    = el('q-filter-type').value;
    let url = '/admin/questions';
    const params = [];
    if (program) params.push('program=' + program);
    if (diff)    params.push('difficulty=' + diff);
    if (type)    params.push('type=' + type);
    if (params.length) url += '?' + params.join('&');

    try {
      const qs = await API.get(url);
      el('questions-count').textContent = `إجمالي: ${qs.length} سؤال`;
      const tbody = el('questions-tbody');
      if (!qs.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-muted text-center" style="padding:2rem">لا توجد أسئلة تطابق الفلتر</td></tr>';
        return;
      }
      tbody.innerHTML = qs.map((q, i) => `
        <tr>
          <td>${q.id}</td>
          <td><span class="badge ${PROGRAM_CLASSES[q.program]}">${PROGRAM_LABELS[q.program]}</span></td>
          <td><span class="badge ${q.difficulty === 'easy' ? 'badge-success' : q.difficulty === 'hard' ? 'badge-danger' : 'badge-warning'}">${DIFFICULTY_LABELS[q.difficulty]}</span></td>
          <td><span class="badge badge-gray">${TYPE_LABELS[q.type]}</span></td>
          <td>${q.question_text.substring(0, 100)}${q.question_text.length > 100 ? '...' : ''}</td>
          <td><span class="badge ${q.is_active ? 'badge-success' : 'badge-danger'}">${q.is_active ? 'نشط' : 'معطّل'}</span></td>
          <td>
            <button class="btn btn-danger btn-sm" onclick="Admin.deleteQuestion(${q.id})">حذف</button>
          </td>
        </tr>
      `).join('');
    } catch (e) { toast(e.message, 'danger'); }
  },

  async deleteQuestion(id) {
    if (!confirm('هل تريد إلغاء تفعيل هذا السؤال؟')) return;
    try {
      await API.del(`/admin/questions/${id}`);
      toast('تم حذف السؤال من البنك', 'success');
      this.loadQuestions();
    } catch (e) { toast(e.message, 'danger'); }
  },

  // ── Violations ─────────────────────────────────────────
  async loadViolations() {
    try {
      const attempts = await API.get('/admin/attempts');
      const withViolations = attempts.filter(a => a.violations > 0);
      const tbody = el('violations-tbody');
      if (!withViolations.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-muted text-center" style="padding:2rem">لا توجد مخالفات مسجّلة</td></tr>';
        return;
      }
      tbody.innerHTML = withViolations.map((a, i) => `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${a.full_name}</strong><br><small class="text-muted">${a.username}</small></td>
          <td>${a.id}</td>
          <td>${a.score} / ${a.total_possible}</td>
          <td><span class="badge badge-danger">${a.violations}</span></td>
          <td>${this._statusBadge(a.status)}</td>
          <td><button class="btn btn-outline btn-sm" onclick="Admin.viewAttempt(${a.id})">تفاصيل</button></td>
        </tr>
      `).join('');
    } catch (e) { toast(e.message, 'danger'); }
  },

  // ── Settings ───────────────────────────────────────────
  async loadSettings() {
    try {
      const data = await API.get('/admin/settings');
      const { settings, exam } = data;
      el('set-exam-title').value          = exam.title || '';
      el('set-exam-instructions').value   = exam.instructions || '';
      el('set-allow-retry').checked       = settings.allow_retry_global === '1';
      el('set-answers-visible').checked   = settings.answers_visible === '1';
      el('set-maintenance').checked       = settings.maintenance_mode === '1';
      el('set-violation-timeout').value   = exam.violation_timeout_seconds || 5;
      el('set-violation-penalty').value   = exam.violation_penalty || 1;
      el('set-time-limit').value          = exam.time_limit_minutes || 0;
    } catch (e) { toast(e.message, 'danger'); }
  },

  async saveSettings() {
    const title = el('set-exam-title').value.trim();
    const instructions = el('set-exam-instructions').value;
    if (!title) {
      toast('يرجى إدخال اسم الاختبار', 'warning');
      return;
    }
    try {
      await API.patch('/admin/settings', {
        title,
        instructions,
        allow_retry_global:          el('set-allow-retry').checked,
        answers_visible:             el('set-answers-visible').checked,
        maintenance_mode:            el('set-maintenance').checked,
        violation_timeout_seconds:   parseInt(el('set-violation-timeout').value),
        violation_penalty:           parseFloat(el('set-violation-penalty').value),
        time_limit_minutes:          parseInt(el('set-time-limit').value),
        allow_retry:                 el('set-allow-retry').checked,
      });
      toast('تم حفظ الإعدادات بنجاح', 'success');
    } catch (e) { toast(e.message, 'danger'); }
  },
};

// Expose to global scope
window.App   = App;
window.Admin = Admin;

// ── Bootstrap ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
