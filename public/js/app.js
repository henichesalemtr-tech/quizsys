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

  async request(method, path, body, tokenOverride) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    const token = tokenOverride || this.token;
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    if (body)       opts.body = JSON.stringify(body);

    const res = await fetch(this.base + path, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'خطأ في الخادم');
    return data;
  },

  get  (path, token)       { return this.request('GET',    path, null, token); },
  post (path, body, token) { return this.request('POST',   path, body, token); },
  patch(path, body, token) { return this.request('PATCH',  path, body, token); },
  del  (path, token)       { return this.request('DELETE', path, null, token); },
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

const PROGRAM_LABELS = {
  word: 'Microsoft Word',
  powerpoint: 'Microsoft PowerPoint',
  excel: 'Microsoft Excel',
  os_intro: 'مدخل إلى نظام التشغيل',
  file_system: 'نظام الملفات والتخزين',
};
const PROGRAM_CLASSES = {
  word: 'program-word',
  powerpoint: 'program-powerpoint',
  excel: 'program-excel',
  os_intro: 'program-os_intro',
  file_system: 'program-file_system',
};
const EXAM_SHORT_LABELS = { 1: 'Microsoft Office', 2: 'أنظمة التشغيل ونظام الملفات' };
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
// SHARED ANSWER / REVIEW UI HELPERS
// ══════════════════════════════════════════════════════════
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function isAnswerProvided(value) {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.values(value).some(v => v !== undefined && v !== null && String(v).trim() !== '');
  return true;
}

function getMatchParts(options) {
  const data = typeof options === 'string' ? JSON.parse(options) : options;
  if (!data || typeof data !== 'object') return { items: [], matches: [] };
  return {
    items: data.items || data.left || [],
    matches: data.matches || data.right || [],
  };
}

function optionTextById(options, id) {
  const list = Array.isArray(options) ? options : [];
  const found = list.find(o => String(o.id) === String(id));
  return found ? found.text : id;
}

/**
 * Render the model / student answer as readable HTML (used in reviews + PDF).
 */
function formatAnswerValue(q, value) {
  if (!isAnswerProvided(value)) {
    return '<span class="text-muted">— لم تُجب —</span>';
  }

  switch (q.type) {
    case 'mcq':
    case 'truefalse':
    case 'scenario':
      return escapeHtml(optionTextById(q.options, value));

    case 'multi':
      return Array.isArray(value)
        ? `<ul class="review-inline-list">${value.map(v => `<li>${escapeHtml(optionTextById(q.options, v))}</li>`).join('')}</ul>`
        : escapeHtml(value);

    case 'short':
      return escapeHtml(value);

    case 'order':
      return Array.isArray(value)
        ? `<ol class="review-inline-list">${value.map(v => `<li>${escapeHtml(optionTextById(q.options, v))}</li>`).join('')}</ol>`
        : escapeHtml(value);

    case 'match': {
      const { items, matches } = getMatchParts(q.options);
      const matchText = id => {
        const m = matches.find(x => String(x.id) === String(id));
        return m ? m.text : id;
      };
      return `<ul class="review-inline-list">${Object.entries(value).map(([key, val]) => {
        const item = items.find(x => String(x.id) === String(key));
        return `<li>${escapeHtml(item ? item.text : key)} <span class="review-arrow">←</span> ${escapeHtml(matchText(val))}</li>`;
      }).join('')}</ul>`;
    }

    default:
      return escapeHtml(value);
  }
}

/**
 * Build the answer input UI for any question type.
 * onChange(answer) is fired whenever the student's answer changes.
 */
function buildAnswerUI(q, currentAnswer, onChange) {
  const wrap = document.createElement('div');
  const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

  if (q.type === 'mcq' || q.type === 'truefalse' || q.type === 'scenario') {
    const list = document.createElement('ul');
    list.className = 'options-list';
    (q.options || []).forEach((opt, i) => {
      const li = document.createElement('li');
      li.className = 'option-item' + (currentAnswer === opt.id ? ' selected' : '');
      li.dataset.value = opt.id;
      li.innerHTML = `
        <div class="option-letter">${letters[i] || escapeHtml(opt.id)}</div>
        <div class="option-text">${escapeHtml(opt.text)}</div>
      `;
      li.onclick = () => {
        list.querySelectorAll('.option-item').forEach(x => x.classList.remove('selected'));
        li.classList.add('selected');
        onChange(opt.id);
      };
      list.appendChild(li);
    });
    wrap.appendChild(list);
  }

  else if (q.type === 'multi') {
    const list = document.createElement('ul');
    list.className = 'options-list';
    const selectedArr = Array.isArray(currentAnswer) ? currentAnswer.map(String) : [];
    (q.options || []).forEach((opt, i) => {
      const li = document.createElement('li');
      li.className = 'option-item' + (selectedArr.includes(String(opt.id)) ? ' selected' : '');
      li.dataset.value = opt.id;
      li.innerHTML = `
        <div class="option-letter" style="border-radius:4px">${letters[i] || escapeHtml(opt.id)}</div>
        <div class="option-text">${escapeHtml(opt.text)}</div>
      `;
      li.onclick = () => {
        li.classList.toggle('selected');
        const sel = [...list.querySelectorAll('.option-item.selected')].map(x => x.dataset.value);
        onChange(sel);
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
    inp.addEventListener('input', () => onChange(inp.value));
    wrap.appendChild(inp);
  }

  else if (q.type === 'order') {
    const allOptions = Array.isArray(q.options) ? q.options : [];
    const ordered = [];
    const used = new Set();

    const seed = Array.isArray(currentAnswer) && currentAnswer.length
      ? currentAnswer
      : allOptions.map(o => o.id);

    for (const id of seed) {
      const opt = allOptions.find(o => String(o.id) === String(id));
      if (opt && !used.has(String(opt.id))) {
        used.add(String(opt.id));
        ordered.push(opt);
      }
    }
    allOptions.forEach(o => {
      if (!used.has(String(o.id))) {
        used.add(String(o.id));
        ordered.push(o);
      }
    });

    const hint = document.createElement('p');
    hint.className = 'text-muted mb-2';
    hint.style.fontSize = '.85rem';
    hint.textContent = 'رتّب الخطوات بالضغط على الأسهم ⬆️ ⬇️، أو اختر رقم الترتيب من القائمة. لا حاجة للسحب.';

    const list = document.createElement('div');
    list.className = 'order-list';

    const emit = () => onChange(ordered.map(o => o.id));

    const paint = () => {
      list.innerHTML = '';
      ordered.forEach((opt, idx) => {
        const item = document.createElement('div');
        item.className = 'order-item';
        item.dataset.id = opt.id;
        item.innerHTML = `
          <span class="order-pos">${idx + 1}</span>
          <span class="order-text">${escapeHtml(opt.text)}</span>
          <span class="order-controls">
            <button type="button" class="order-btn" data-move="up" title="تحريك لأعلى" aria-label="تحريك لأعلى" ${idx === 0 ? 'disabled' : ''}>▲</button>
            <button type="button" class="order-btn" data-move="down" title="تحريك لأسفل" aria-label="تحريك لأسفل" ${idx === ordered.length - 1 ? 'disabled' : ''}>▼</button>
            <select class="order-pos-select" title="نقل إلى الترتيب" aria-label="نقل إلى الترتيب">
              ${ordered.map((_, pos) => `<option value="${pos}" ${pos === idx ? 'selected' : ''}>${pos + 1}</option>`).join('')}
            </select>
          </span>
        `;

        item.querySelector('[data-move="up"]').onclick = () => {
          if (idx === 0) return;
          const [moved] = ordered.splice(idx, 1);
          ordered.splice(idx - 1, 0, moved);
          emit();
          paint();
        };
        item.querySelector('[data-move="down"]').onclick = () => {
          if (idx === ordered.length - 1) return;
          const [moved] = ordered.splice(idx, 1);
          ordered.splice(idx + 1, 0, moved);
          emit();
          paint();
        };
        item.querySelector('.order-pos-select').onchange = (e) => {
          const target = Number(e.target.value);
          if (!Number.isInteger(target) || target === idx || target < 0 || target >= ordered.length) return;
          const [moved] = ordered.splice(idx, 1);
          ordered.splice(target, 0, moved);
          emit();
          paint();
        };

        list.appendChild(item);
      });
    };

    paint();
    wrap.appendChild(hint);
    wrap.appendChild(list);
  }

  else if (q.type === 'match') {
    const { items, matches } = getMatchParts(q.options);
    const currentMatch = (currentAnswer && typeof currentAnswer === 'object') ? currentAnswer : {};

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
        matches.map(m => `<option value="${escapeHtml(m.id)}" ${String(currentMatch[item.id]) === String(m.id) ? 'selected' : ''}>${escapeHtml(m.text)}</option>`).join('');

      sel.addEventListener('change', () => {
        const next = { ...(currentAnswer && typeof currentAnswer === 'object' ? currentAnswer : {}) };
        next[item.id] = sel.value;
        onChange(next);
      });

      row.appendChild(leftDiv);
      row.appendChild(arrow);
      row.appendChild(sel);
      container.appendChild(row);
    });

    wrap.appendChild(container);
  }

  return wrap;
}

/**
 * Build one review card (model answer + explanation) for exam / practice results.
 */
function buildReviewCard(q, index) {
  const card = document.createElement('div');
  card.className = 'card review-card';

  const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  const correctAnswer = q.correct_answer;
  let optionsHTML = '';

  if (Array.isArray(q.options)) {
    optionsHTML = '<ul class="options-list mt-2">' +
      q.options.map((opt, idx) => {
        const isCorrect = Array.isArray(correctAnswer)
          ? correctAnswer.map(String).includes(String(opt.id))
          : String(correctAnswer) === String(opt.id);
        const isStudent = Array.isArray(q.student_answer)
          ? q.student_answer.map(String).includes(String(opt.id))
          : String(q.student_answer) === String(opt.id);
        let cls = '';
        if (isCorrect) cls = ' correct';
        else if (isStudent) cls = ' wrong';
        return `<li class="option-item${cls}">
          <div class="option-letter">${letters[idx] || escapeHtml(opt.id)}</div>
          <div class="option-text">${escapeHtml(opt.text)}${isCorrect ? ' ✅' : ''}${isStudent && !isCorrect ? ' ❌' : ''}</div>
        </li>`;
      }).join('') +
      '</ul>';
  }

  let statusBadge = '';
  if (q.is_correct === true) statusBadge = '<span class="badge badge-success">✅ صحيح</span>';
  else if (q.is_correct === false) statusBadge = '<span class="badge badge-danger">❌ خطأ</span>';

  const hasModel = correctAnswer !== undefined && correctAnswer !== null;
  const modelBlock = hasModel
    ? `<div class="review-answer-item correct">
         <div class="review-label">الإجابة النموذجية</div>
         <div>${formatAnswerValue(q, correctAnswer)}</div>
       </div>`
    : '';

  card.innerHTML = `
    <div class="review-head">
      <span class="badge badge-gray">سؤال ${index + 1}</span>
      <span class="badge ${PROGRAM_CLASSES[q.program] || 'badge-gray'}">${PROGRAM_LABELS[q.program] || escapeHtml(q.program)}</span>
      ${TYPE_LABELS[q.type] ? `<span class="badge badge-gray">${TYPE_LABELS[q.type]}</span>` : ''}
      ${statusBadge}
    </div>
    <p class="question-text" style="font-size:1rem">${escapeHtml(q.question_text)}</p>
    ${optionsHTML}
    <div class="review-answer-grid">
      <div class="review-answer-item">
        <div class="review-label">إجابتك</div>
        <div>${formatAnswerValue(q, q.student_answer)}</div>
      </div>
      ${modelBlock}
    </div>
    ${q.explanation ? `<div class="explanation-box show"><strong>💡 التفسير:</strong> ${escapeHtml(q.explanation)}</div>` : ''}
  `;

  return card;
}

function renderReviewInto(container, questions) {
  if (!container) return;
  container.innerHTML = '';
  if (!Array.isArray(questions) || !questions.length) {
    container.innerHTML = '<p class="text-muted text-center">لا توجد أسئلة للمراجعة.</p>';
    return;
  }
  questions.forEach((q, i) => container.appendChild(buildReviewCard(q, i)));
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

    // Open practice portal: /test
    if (slug === 'test') {
      await Practice.init();
      return;
    }

    // Trainees Ranking page: /ranking
    if (slug === 'ranking') {
      await Leaderboard.initRanking();
      return;
    }

    // Top 10 Leaderboard page: /top10
    if (slug === 'top10') {
      await Leaderboard.initTop10();
      return;
    }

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
      let html = '<a href="/test" class="btn btn-outline btn-sm">🎯 بوابة المراجعة الحرة</a>';
      html += ' <a href="/ranking" class="btn btn-ghost btn-sm">📊 الترتيب</a>';
      html += ' <a href="/top10" class="btn btn-ghost btn-sm">🏆 أفضل 10</a>';
      if (API.token && this.user && this.user.role === 'admin') {
        html += ' <a href="/admin-sa" class="btn btn-outline btn-sm">⚙️ لوحة التحكم</a>';
      }
      navActions.innerHTML = html;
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
        if (el('inv-login-exam-title')) el('inv-login-exam-title').textContent = info.exam_title || '';
        el('inv-login-error').classList.add('hidden');
        showPage('page-invite-login');
      } else {
        if (el('inv-reg-exam-title')) el('inv-reg-exam-title').textContent = info.exam_title || 'مهارات استخدام حزمة Microsoft Office';
        el('inv-reg-error').classList.add('hidden');
        showPage('page-invite-register');
      }
    } catch (err) {
      await this._showLandingPage();
      toast(err.message || 'رابط التسجيل غير صالح', 'danger', 5000);
    }
  },

  async routeAfterLogin(opts = {}) {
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
    let checkStatus = 'ready';
    try {
      const check = await API.get('/exam/check');
      checkStatus = check.status;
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

    // Direct start for invite link flow when ready
    if (opts.directStart && checkStatus === 'ready') {
      await this.startExam();
      return;
    }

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
        await this.routeAfterLogin({ directStart: true });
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
        await this.routeAfterLogin({ directStart: true });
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
      else if (!this.violatedQuestions.has(q.id) && isAnswerProvided(this.answers[q.id])) btn.classList.add('answered');
    });

    const answered = Object.keys(this.answers).filter(k => isAnswerProvided(this.answers[k])).length;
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
    return buildAnswerUI(q, currentAnswer, (answer) => {
      this.answers[q.id] = answer;
      this._saveAnswerDebounced(q.id, answer);
      this._updateGrid();
    });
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
    const unanswered = this.questions.filter(q => !isAnswerProvided(this.answers[q.id])).length;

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
    el('result-status-msg').textContent = '✅ انتهى الاختبار';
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
    renderReviewInto(el('result-questions-list'), questions);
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
// OPEN PRACTICE PORTAL (/test)
// ══════════════════════════════════════════════════════════
const Practice = {
  token: null,
  attemptId: null,
  fullName: '',
  examId: 1,
  examTitle: '',
  questions: [],
  answers: {},
  violatedQuestions: null,
  currentIndex: 0,
  totalPossible: 0,
  result: null,
  subjects: [],
  _saveTimer: null,
  _bound: false,

  async init() {
    showPage('page-practice');
    document.title = 'بوابة المراجعة الحرة — QuizSys';
    this._bindOnce();
    await this._loadInfo();
    await this._restoreSession();
  },

  _bindOnce() {
    if (this._bound) return;
    this._bound = true;

    const form = el('practice-start-form');
    if (form) form.addEventListener('submit', (e) => { e.preventDefault(); this.start(); });

    el('pr-btn-prev')?.addEventListener('click', () => this.prev());
    el('pr-btn-next')?.addEventListener('click', () => this.next());
    el('pr-btn-submit')?.addEventListener('click', () => this.confirmSubmit());
    el('pr-btn-result-print')?.addEventListener('click', () => this.printPdf());
    el('pr-btn-restart')?.addEventListener('click', () => this.restart());
  },

  async _loadInfo() {
    const note = el('practice-info-note');
    try {
      const info = await API.get('/practice/info');
      this.subjects = info.subjects || [];
      const container = el('practice-subjects');
      if (container) {
        container.innerHTML = this.subjects.map(s => {
          const limitNote = s.limit > 0
            ? `سيُعرض ${Math.min(s.limit, s.question_count)} سؤالاً من ${s.question_count}`
            : `جميع الأسئلة المتاحة (${s.question_count})`;
          return `
            <label class="practice-subject-card ${s.enabled ? '' : 'disabled'}">
              <input type="radio" name="practice-subject" value="${s.exam_id}" ${s.enabled ? '' : 'disabled'}>
              <span class="practice-subject-body">
                <span class="practice-subject-title">${escapeHtml(s.exam_title)}</span>
                <span class="practice-subject-meta">${s.enabled ? limitNote : 'غير متاح حالياً'}</span>
              </span>
            </label>
          `;
        }).join('');

        const enabled = this.subjects.filter(s => s.enabled);
        const radios = container.querySelectorAll('input[name="practice-subject"]');
        radios.forEach(r => { r.checked = false; });
        if (enabled.length) {
          const first = container.querySelector(`input[value="${enabled[0].exam_id}"]`);
          if (first) first.checked = true;
        }
      }

      if (!info.enabled) {
        if (note) {
          note.textContent = 'بوابة المراجعة غير مفعّلة حالياً. يرجى المحاولة لاحقاً.';
          note.classList.remove('hidden');
        }
        const btn = el('btn-practice-start');
        if (btn) btn.disabled = true;
      }
    } catch (e) {
      if (note) {
        note.textContent = e.message || 'تعذر تحميل بيانات المراجعة.';
        note.classList.remove('hidden');
      }
    }
  },

  async _restoreSession() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('quiz_practice_session') || 'null'); } catch {}
    if (!saved?.token || !saved?.attempt_id) return;

    try {
      const res = await API.get('/practice/result/' + saved.attempt_id, saved.token);
      this.token = saved.token;
      this.attemptId = res.attempt_id;
      this.fullName = res.full_name;
      this.examId = res.exam_id;
      this.examTitle = res.exam_title || EXAM_SHORT_LABELS[res.exam_id] || '';
      this.totalPossible = res.total_possible;
      this._showResult(res);
    } catch {
      sessionStorage.removeItem('quiz_practice_session');
    }
  },

  async start() {
    const nameInput = el('practice-fullname');
    const fullName = (nameInput?.value || '').trim();
    const selected = document.querySelector('input[name="practice-subject"]:checked');
    const btn = el('btn-practice-start');

    if (fullName.length < 2) {
      toast('يرجى إدخال الاسم الكامل (حرفان على الأقل)', 'warning');
      nameInput?.focus();
      return;
    }
    if (!selected) {
      toast('يرجى اختيار القسم', 'warning');
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'جارٍ تجهيز الأسئلة...'; }
    const note = el('practice-info-note');
    note?.classList.add('hidden');

    try {
      const res = await API.post('/practice/start', {
        full_name: fullName,
        exam_id: Number(selected.value),
      });

      this.token = res.token;
      this.attemptId = res.attempt_id;
      this.fullName = res.full_name;
      this.examId = res.exam_id;
      this.examTitle = res.exam_title || EXAM_SHORT_LABELS[res.exam_id] || '';
      this.questions = res.questions || [];
      this.answers = res.answers || {};
      this.currentIndex = 0;
      this.totalPossible = res.total_possible || 0;
      this.result = null;

      sessionStorage.setItem('quiz_practice_session', JSON.stringify({
        token: res.token,
        attempt_id: res.attempt_id,
      }));

      this._showExamView();
    } catch (e) {
      toast(e.message, 'danger', 5000);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🚀 ابدأ المراجعة'; }
    }
  },

  _showExamView() {
    el('practice-setup').style.display = 'none';
    el('practice-result-view').style.display = 'none';
    el('practice-exam-view').style.display = 'block';

    el('pr-exam-user').textContent = this.fullName;
    el('pr-exam-title').textContent = this.examTitle;
    el('pr-total-count').textContent = this.questions.length;

    this._buildGrid();
    this._renderQuestion(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  _buildGrid() {
    const grid = el('pr-q-grid');
    if (!grid) return;
    grid.innerHTML = '';
    this.questions.forEach((q, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'q-grid-btn' + (i === 0 ? ' current' : '');
      btn.textContent = i + 1;
      btn.id = `pr-qgrid-${i}`;
      btn.onclick = () => { this._saveCurrentAnswer(); this.currentIndex = i; this._renderQuestion(i); };
      grid.appendChild(btn);
    });
  },

  _updateProgress() {
    this.questions.forEach((q, i) => {
      const btn = el(`pr-qgrid-${i}`);
      if (!btn) return;
      btn.className = 'q-grid-btn';
      if (i === this.currentIndex) btn.classList.add('current');
      else if (isAnswerProvided(this.answers[q.id])) btn.classList.add('answered');
    });

    const answered = this.questions.filter(q => isAnswerProvided(this.answers[q.id])).length;
    const pct = this.questions.length ? (answered / this.questions.length * 100) : 0;
    el('pr-answered-count').textContent = answered;
    el('pr-progress-bar').style.width = pct + '%';
    el('pr-sidebar-progress').style.width = pct + '%';
  },

  _renderQuestion(index) {
    const q = this.questions[index];
    if (!q) return;

    el('pr-q-number').textContent = `السؤال ${index + 1} / ${this.questions.length}`;
    const badge = el('pr-q-program');
    badge.textContent = PROGRAM_LABELS[q.program] || q.program;
    badge.className = 'badge ' + (PROGRAM_CLASSES[q.program] || 'badge-gray');
    el('pr-q-text').textContent = q.question_text;

    el('pr-btn-prev').style.display = index === 0 ? 'none' : '';
    el('pr-btn-next').style.display = index === this.questions.length - 1 ? 'none' : '';
    el('pr-btn-submit').style.display = index === this.questions.length - 1 ? '' : 'none';

    const container = el('pr-q-options');
    container.innerHTML = '';
    container.appendChild(buildAnswerUI(q, this.answers[q.id], (answer) => {
      this.answers[q.id] = answer;
      this._saveAnswerDebounced(q.id, answer);
      this._updateProgress();
    }));

    this._updateProgress();
  },

  _saveAnswerDebounced(qId, answer) {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._saveAnswer(qId, answer), 600);
  },

  async _saveAnswer(qId, answer) {
    try {
      await API.patch('/practice/answer', {
        attempt_id: this.attemptId,
        question_id: qId,
        answer,
      }, this.token);
    } catch {}
  },

  _saveCurrentAnswer() {
    const q = this.questions[this.currentIndex];
    if (q && isAnswerProvided(this.answers[q.id])) {
      this._saveAnswer(q.id, this.answers[q.id]);
    }
  },

  prev() {
    this._saveCurrentAnswer();
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this._renderQuestion(this.currentIndex);
    }
  },

  next() {
    this._saveCurrentAnswer();
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      this._renderQuestion(this.currentIndex);
    }
  },

  confirmSubmit() {
    this._saveCurrentAnswer();
    const unanswered = this.questions.filter(q => !isAnswerProvided(this.answers[q.id])).length;
    const warn = el('pr-submit-warning');
    if (warn) {
      if (unanswered > 0) {
        warn.textContent = `تنبيه: لم تُجب على ${unanswered} سؤال. ستُحتسب كإجابات خاطئة.`;
        warn.style.display = 'block';
      } else {
        warn.style.display = 'none';
      }
    }
    openModal('modal-practice-submit');
  },

  async submit() {
    closeModal('modal-practice-submit');
    const btn = el('pr-btn-submit');
    if (btn) btn.disabled = true;
    clearTimeout(this._saveTimer);

    try {
      const res = await API.post('/practice/submit', {
        attempt_id: this.attemptId,
        answers: this.answers,
      }, this.token);

      this.result = res;
      sessionStorage.setItem('quiz_practice_session', JSON.stringify({
        token: this.token,
        attempt_id: this.attemptId,
      }));
      this._showResult(res);
    } catch (e) {
      toast(e.message, 'danger', 5000);
      if (btn) btn.disabled = false;
    }
  },

  _showResult(res) {
    this.result = res;
    el('practice-setup').style.display = 'none';
    el('practice-exam-view').style.display = 'none';
    el('practice-result-view').style.display = 'block';

    const total = res.total_possible || this.totalPossible || 0;
    el('pr-result-score').textContent = res.score;
    el('pr-result-total').textContent = `/ ${total}`;
    el('pr-result-correct').textContent = res.correct_count;
    el('pr-result-wrong').textContent = res.wrong_count;
    el('pr-result-count').textContent = (res.questions || []).length;

    const pct = total > 0 ? (res.score / total) * 100 : 0;
    let gradeLabel = 'ضعيف';
    if (pct >= 90) gradeLabel = 'ممتاز';
    else if (pct >= 75) gradeLabel = 'جيد جداً';
    else if (pct >= 60) gradeLabel = 'جيد';
    else if (pct >= 50) gradeLabel = 'مقبول';
    el('pr-result-grade').textContent = gradeLabel;

    const circle = el('pr-result-circle');
    circle.className = 'result-score-circle';
    if (pct >= 75) circle.classList.add('excellent');
    else if (pct < 50) circle.classList.add('poor');
    else circle.classList.add('good');

    el('pr-result-name').textContent = res.full_name;
    el('pr-result-subject').textContent = res.exam_title || EXAM_SHORT_LABELS[res.exam_id] || '';
    el('pr-result-date').textContent = formatDate(res.submitted_at);

    renderReviewInto(el('pr-result-review'), res.questions || []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  restart() {
    clearTimeout(this._saveTimer);
    sessionStorage.removeItem('quiz_practice_session');
    this.token = null;
    this.attemptId = null;
    this.questions = [];
    this.answers = {};
    this.currentIndex = 0;
    this.result = null;

    el('practice-exam-view').style.display = 'none';
    el('practice-result-view').style.display = 'none';
    el('practice-setup').style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this._loadInfo();
  },

  _pdfQuestion(q, index, includeAnswers) {
    const optionsHTML = Array.isArray(q.options)
      ? `<ol class="opts">${q.options.map(o => `<li>${escapeHtml(o.text)}</li>`).join('')}</ol>`
      : '';

    let modelHTML = '';
    if (includeAnswers && q.correct_answer !== undefined && q.correct_answer !== null) {
      modelHTML = `<div class="model">
        <div><strong>الإجابة النموذجية:</strong> ${formatAnswerValue(q, q.correct_answer)}</div>
        ${q.explanation ? `<div class="exp"><strong>التفسير:</strong> ${escapeHtml(q.explanation)}</div>` : ''}
      </div>`;
    }

    return `
      <section class="q">
        <div class="q-head">
          <span class="q-num">${index + 1}</span>
          <span class="q-type">${TYPE_LABELS[q.type] || escapeHtml(q.type)}</span>
          <span class="q-type">${PROGRAM_LABELS[q.program] || escapeHtml(q.program)}</span>
        </div>
        <div class="q-text">${escapeHtml(q.question_text)}</div>
        ${optionsHTML}
        ${modelHTML}
      </section>
    `;
  },

  printPdf() {
    const questions = this.result?.questions || [];
    if (!questions.length) {
      toast('لا توجد أسئلة لتحميلها', 'warning');
      return;
    }

    const includeAnswers = el('pr-pdf-include-answers')?.checked !== false;
    const win = window.open('', '_blank');
    if (!win) {
      toast('يرجى السماح بالنوافذ المنبثقة لإتمام التحميل', 'warning', 5000);
      return;
    }

    const total = this.result.total_possible || this.totalPossible || 0;
    const body = questions.map((q, i) => this._pdfQuestion(q, i, includeAnswers)).join('');

    win.document.write(`<!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>أسئلة المراجعة — ${escapeHtml(this.result.exam_title || '')}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap');
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'IBM Plex Sans Arabic', sans-serif; direction: rtl; padding: 26px; color: #111827; background: #fff; line-height: 1.7; }
          .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; }
          .btn-print { background: #1a56db; color: #fff; border: none; padding: 10px 22px; border-radius: 8px; font-family: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
          h1 { font-size: 22px; margin-bottom: 4px; }
          .meta { color: #6b7280; font-size: 12.5px; margin-bottom: 18px; padding-bottom: 12px; border-bottom: 1px solid #e5e7eb; }
          .q { border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; margin-bottom: 12px; break-inside: avoid; page-break-inside: avoid; }
          .q-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; }
          .q-num { background: #1a56db; color: #fff; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 700; }
          .q-type { font-size: 11px; color: #6b7280; background: #f3f4f6; padding: 2px 8px; border-radius: 999px; }
          .q-text { font-weight: 600; line-height: 1.85; margin-bottom: 8px; }
          .opts { margin: 0; padding-inline-start: 22px; color: #374151; font-size: 14px; line-height: 1.9; }
          .model { margin-top: 10px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 8px 12px; font-size: 13px; }
          .model ul, .model ol { padding-inline-start: 20px; }
          .exp { margin-top: 4px; color: #065f46; }
          @media print {
            body { padding: 0; }
            .toolbar { display: none; }
            .q { box-shadow: none; }
          }
        </style>
      </head>
      <body>
        <div class="toolbar">
          <div>
            <h1>أسئلة المراجعة — ${escapeHtml(this.result.exam_title || '')}</h1>
            <div class="meta">
              الطالب: <strong>${escapeHtml(this.result.full_name || '')}</strong>
              &nbsp;•&nbsp; العلامة: <strong>${this.result.score} / ${total}</strong>
              &nbsp;•&nbsp; التاريخ: ${escapeHtml(formatDate(this.result.submitted_at))}
            </div>
          </div>
          <button class="btn-print" onclick="window.print()">🖨️ طباعة / حفظ PDF</button>
        </div>
        ${body}
      </body>
      </html>`);
    win.document.close();
  },
};

// ══════════════════════════════════════════════════════════
// ADMIN DASHBOARD
// ══════════════════════════════════════════════════════════
const Admin = {
  currentPanel: 'dashboard',
  _practiceSubject: 1,
  _practiceAttemptsCache: [],
  _practiceSettings: null,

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
      practice:   () => this.loadPractice(),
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

  _inviteSubject: 1,
  _attemptSubject: 1,
  _questionSubject: 1,
  _attemptsCache: [],
  _questionsCache: [],
  _SUBJECT_PROGRAMS: {
    1: ['word', 'powerpoint', 'excel'],
    2: ['os_intro', 'file_system'],
  },

  _setSubjectTab(containerId, subjectId) {
    document.querySelectorAll(`#${containerId} .subject-tab`).forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.subject) === Number(subjectId));
    });
  },

  setInviteSubject(subjectId) {
    this._inviteSubject = Number(subjectId) || 1;
    this._setSubjectTab('invites-subject-tabs', this._inviteSubject);
    this.renderInvites();
  },

  async loadInvites() {
    try {
      this._invitesCache = await API.get('/admin/invites');
      this.renderInvites();
    } catch (e) {
      toast(e.message, 'danger');
    }
  },

  renderInvites() {
    const selAll = el('select-all-invites');
    if (selAll) selAll.checked = false;
    el('btn-bulk-delete-invites')?.classList.add('hidden');

    const all = this._invitesCache || [];
    const c1 = all.filter(inv => Number(inv.exam_id || 1) === 1).length;
    const c2 = all.filter(inv => Number(inv.exam_id || 1) === 2).length;
    if (el('invites-count-1')) el('invites-count-1').textContent = c1;
    if (el('invites-count-2')) el('invites-count-2').textContent = c2;

    const invites = all.filter(inv => Number(inv.exam_id || 1) === this._inviteSubject);
    const tbody = el('invites-tbody');
    if (!tbody) return;
    if (!invites.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-muted text-center" style="padding:1.5rem">لا توجد روابط في هذا القسم بعد</td></tr>';
      return;
    }
    const origin = window.location.origin;
    tbody.innerHTML = invites.map((inv, i) => {
      const url = `${origin}/${inv.username}`;
      const claimed = Boolean(inv.user_id || inv.claimed_at);
      const examLabel = EXAM_SHORT_LABELS[inv.exam_id] || inv.exam_title || 'Microsoft Office';
      const examBadge = inv.exam_id === 2 ? 'badge-primary' : 'badge-gray';
      return `
        <tr>
          <td><input type="checkbox" class="invite-chk" value="${inv.id}" onchange="Admin.updateBulkInviteBtn()"></td>
          <td>${i + 1}</td>
          <td><code dir="ltr">${inv.username}</code></td>
          <td><span class="badge ${examBadge}">${examLabel}</span></td>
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
    const exam_id = parseInt(el('bulk-invite-exam-id')?.value || '1', 10) || 1;
    const errEl = el('bulk-invite-error');
    errEl.classList.add('hidden');

    try {
      const res = await API.post('/admin/invites/bulk', { count, prefix, exam_id });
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
        : this._invitesCache.filter(inv => Number(inv.exam_id || 1) === this._inviteSubject);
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
    const exam_id = parseInt(el('invite-exam-id')?.value || '1', 10) || 1;
    const errEl = el('generate-invite-error');
    errEl.classList.add('hidden');

    try {
      const res = await API.post('/admin/invites', { username, exam_id });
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
  setAttemptSubject(subjectId) {
    this._attemptSubject = Number(subjectId) || 1;
    this._setSubjectTab('attempts-subject-tabs', this._attemptSubject);
    this.renderAttempts();
  },

  async loadAttempts() {
    try {
      this._attemptsCache = await API.get('/admin/attempts');
      this.renderAttempts();
    } catch (e) { toast(e.message, 'danger'); }
  },

  renderAttempts() {
    const all = this._attemptsCache || [];
    const c1 = all.filter(a => Number(a.exam_id || 1) === 1).length;
    const c2 = all.filter(a => Number(a.exam_id || 1) === 2).length;
    if (el('attempts-count-1')) el('attempts-count-1').textContent = c1;
    if (el('attempts-count-2')) el('attempts-count-2').textContent = c2;

    const attempts = all.filter(a => Number(a.exam_id || 1) === this._attemptSubject);
    const tbody = el('attempts-tbody');
    if (!tbody) return;
    if (!attempts.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-muted text-center" style="padding:2rem">لا توجد محاولات في هذا القسم بعد</td></tr>';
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
  setQuestionSubject(subjectId) {
    this._questionSubject = Number(subjectId) || 1;
    this._setSubjectTab('questions-subject-tabs', this._questionSubject);
    this._syncQuestionProgramOptions();
    this.renderQuestions();
  },

  _syncQuestionProgramOptions() {
    const sel = el('q-filter-program');
    if (!sel) return;
    const opts = this._questionSubject === 2
      ? [
          ['', 'الكل'],
          ['os_intro', 'مدخل إلى نظام التشغيل'],
          ['file_system', 'نظام الملفات والتخزين'],
        ]
      : [
          ['', 'الكل'],
          ['word', 'Microsoft Word'],
          ['powerpoint', 'Microsoft PowerPoint'],
          ['excel', 'Microsoft Excel'],
        ];
    sel.innerHTML = opts.map(([v, label]) => `<option value="${v}">${label}</option>`).join('');
  },

  async loadQuestions() {
    try {
      this._questionsCache = await API.get('/admin/questions');
      this._syncQuestionProgramOptions();
      this.renderQuestions();
    } catch (e) { toast(e.message, 'danger'); }
  },

  renderQuestions() {
    const all = this._questionsCache || [];
    const p1 = new Set(this._SUBJECT_PROGRAMS[1]);
    const p2 = new Set(this._SUBJECT_PROGRAMS[2]);
    if (el('questions-count-1')) el('questions-count-1').textContent = all.filter(q => p1.has(q.program)).length;
    if (el('questions-count-2')) el('questions-count-2').textContent = all.filter(q => p2.has(q.program)).length;

    const program = el('q-filter-program')?.value || '';
    const diff    = el('q-filter-diff')?.value || '';
    const type    = el('q-filter-type')?.value || '';
    const allowedPrograms = new Set(this._SUBJECT_PROGRAMS[this._questionSubject] || this._SUBJECT_PROGRAMS[1]);

    const qs = all.filter(q => {
      if (!allowedPrograms.has(q.program)) return false;
      if (program && q.program !== program) return false;
      if (diff && q.difficulty !== diff) return false;
      if (type && q.type !== type) return false;
      return true;
    });

    el('questions-count').textContent = `إجمالي: ${qs.length} سؤال`;
    const tbody = el('questions-tbody');
    if (!tbody) return;
    if (!qs.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-muted text-center" style="padding:2rem">لا توجد أسئلة تطابق الفلتر</td></tr>';
      return;
    }
    tbody.innerHTML = qs.map((q) => `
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
  },

  async deleteQuestion(id) {
    if (!confirm('هل تريد إلغاء تفعيل هذا السؤال؟')) return;
    try {
      await API.del(`/admin/questions/${id}`);
      toast('تم حذف السؤال من البنك', 'success');
      this.loadQuestions();
    } catch (e) { toast(e.message, 'danger'); }
  },

  // ── Import questions from JSON ─────────────────────────
  downloadQuestionTemplate() {
    const sample = [
      {
        program: 'os_intro',
        difficulty: 'easy',
        type: 'mcq',
        question_text: 'ما المقصود بنظام التشغيل؟',
        options: [
          { id: 'a', text: 'برنامج يدير موارد الحاسوب ويسمح للتطبيقات بالعمل' },
          { id: 'b', text: 'برنامج لتحرير الصور فقط' },
          { id: 'c', text: 'قطعة عتاد داخل المعالج' },
          { id: 'd', text: 'لغة برمجة' },
        ],
        correct_answer: 'a',
        explanation: 'نظام التشغيل وسيط بين المستخدم والعتاد ويدير الموارد.',
        points: 1,
      },
      {
        program: 'file_system',
        difficulty: 'medium',
        type: 'truefalse',
        question_text: 'نظام الملفات هو المسؤول عن تنظيم تخزين البيانات على القرص.',
        options: [
          { id: 'true', text: 'صحيح' },
          { id: 'false', text: 'خطأ' },
        ],
        correct_answer: 'true',
        explanation: 'ينظم نظام الملفات الملفات والمجلدات ويحدد كيفية الوصول إليها.',
        points: 1,
      },
      {
        program: 'word',
        difficulty: 'medium',
        type: 'multi',
        question_text: 'أي من التالي يُعد من مكونات شريط الشاشة في Word؟',
        options: [
          { id: 'a', text: 'شريط العنوان' },
          { id: 'b', text: 'شريط القوائم' },
          { id: 'c', text: 'لوحة المفاتيح' },
          { id: 'd', text: 'شريط الحالة' },
        ],
        correct_answer: ['a', 'b', 'd'],
        explanation: 'لوحة المفاتيح جهاز إدخال وليست مكوّناً من شريط الشاشة.',
        points: 1,
      },
      {
        program: 'excel',
        difficulty: 'easy',
        type: 'short',
        question_text: 'ما اسم الدالة المستخدمة لجمع مجموعة من الخلايا في Excel؟',
        correct_answer: ['SUM', 'sum'],
        explanation: 'الدالة SUM تجمع نطاقاً من الخلايا.',
        points: 1,
      },
      {
        program: 'powerpoint',
        difficulty: 'medium',
        type: 'order',
        question_text: 'رتب خطوات إدراج صورة في شريحة PowerPoint.',
        options: [
          { id: '1', text: 'فتح تبويب إدراج (Insert)' },
          { id: '2', text: 'اختيار Picture' },
          { id: '3', text: 'تحديد الصورة من الجهاز' },
          { id: '4', text: 'الضغط على إدراج' },
        ],
        correct_answer: ['1', '2', '3', '4'],
        explanation: 'هذا هو الترتيب الصحيح لإدراج صورة من الجهاز.',
        points: 1,
      },
      {
        program: 'os_intro',
        difficulty: 'medium',
        type: 'match',
        question_text: 'طابق كل مفهوم مع تعريفه.',
        options: {
          items: [
            { id: '1', text: 'العملية (Process)' },
            { id: '2', text: 'الخيط (Thread)' },
          ],
          matches: [
            { id: 'a', text: 'برنامج قيد التنفيذ' },
            { id: 'b', text: 'أصغر وحدة تنفيذ داخل العملية' },
          ],
        },
        correct_answer: { '1': 'a', '2': 'b' },
        explanation: 'العملية برنامج قيد التنفيذ، والخيط وحدة تنفيذ داخلها.',
        points: 1,
      },
      {
        program: 'word',
        difficulty: 'hard',
        type: 'scenario',
        question_text: 'طالب يريد أن يظهر رأس الصفحة في كل الصفحات. ما الإجراء الأنسب؟',
        options: [
          { id: 'a', text: 'كتابة النص في الصفحة الأولى فقط' },
          { id: 'b', text: 'استخدام Header من تبويب Insert' },
          { id: 'c', text: 'إضافة مربع نص في الصفحة الأخيرة' },
        ],
        correct_answer: 'b',
        explanation: 'رأس الصفحة (Header) يتكرر تلقائياً في جميع الصفحات.',
        points: 1,
      },
    ];

    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'quizsys-questions-sample.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  readImportFile(input) {
    const file = input?.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast('حجم الملف كبير جداً (الحد 2MB)', 'warning');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      el('import-json-text').value = String(reader.result || '');
      toast('تم تحميل الملف، راجع المحتوى ثم اضغط استيراد', 'success');
    };
    reader.onerror = () => toast('تعذر قراءة الملف', 'danger');
    reader.readAsText(file, 'utf-8');
  },

  async importQuestions() {
    const text = (el('import-json-text')?.value || '').trim();
    const resultEl = el('import-json-result');
    const btn = el('btn-import-questions');

    const showResult = (html, type = 'success') => {
      if (!resultEl) return;
      resultEl.className = 'alert alert-' + type;
      resultEl.innerHTML = html;
      resultEl.classList.remove('hidden');
    };

    if (!text) {
      showResult('يرجى لصق محتوى JSON أو اختيار ملف أولاً.', 'warning');
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      showResult('صيغة JSON غير صحيحة: ' + escapeHtml(e.message), 'danger');
      return;
    }

    const questions = Array.isArray(parsed) ? parsed : parsed?.questions;
    if (!Array.isArray(questions) || !questions.length) {
      showResult('يجب أن يحتوي الملف على مصفوفة أسئلة أو الحقل questions.', 'danger');
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'جارٍ الاستيراد...'; }
    resultEl?.classList.add('hidden');

    try {
      const res = await API.post('/admin/questions/import', { questions });
      const errors = Array.isArray(res.errors) ? res.errors : [];
      const errorsHTML = errors.length
        ? `<div style="margin-top:.5rem"><strong>تفاصيل المتخطى:</strong><ul class="import-errors">${errors.map(e => `<li>السؤال ${e.index}: ${escapeHtml(e.error)}</li>`).join('')}</ul></div>`
        : '';
      showResult(
        `<strong>${escapeHtml(res.message || 'اكتمل الاستيراد')}</strong>`
        + `<div style="margin-top:.35rem">تم استيراد: <strong>${res.imported}</strong> — تم تخطي: <strong>${res.skipped}</strong> — الإجمالي: ${res.total}</div>`
        + errorsHTML,
        res.skipped ? 'warning' : 'success'
      );
      if (res.imported > 0) {
        toast(`تم استيراد ${res.imported} سؤالاً بنجاح`, 'success');
        this.loadQuestions();
      }
    } catch (e) {
      showResult(escapeHtml(e.message), 'danger');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '📥 استيراد الأسئلة'; }
    }
  },

  // ── Open practice portal (admin) ───────────────────────
  async loadPractice() {
    await Promise.all([this.loadPracticeSettings(), this.loadPracticeAttempts()]);
  },

  async loadPracticeSettings() {
    try {
      const data = await API.get('/admin/practice/settings');
      this._practiceSettings = data;
      (data.subjects || []).forEach(s => {
        const enabled = el(`practice-enabled-${s.exam_id}`);
        const limit = el(`practice-limit-${s.exam_id}`);
        const count = el(`practice-qcount-${s.exam_id}`);
        if (enabled) enabled.checked = s.enabled;
        if (limit) limit.value = s.limit || 0;
        if (count) count.textContent = s.question_count;
      });
    } catch (e) { toast(e.message, 'danger'); }
  },

  async savePracticeSettings() {
    const enabled = {};
    const limit = {};
    [1, 2].forEach(id => {
      enabled[id] = Boolean(el(`practice-enabled-${id}`)?.checked);
      limit[id] = parseInt(el(`practice-limit-${id}`)?.value || '0', 10) || 0;
    });
    try {
      const res = await API.patch('/admin/practice/settings', { enabled, limit });
      toast(res.message || 'تم حفظ الإعدادات', 'success');
      this.loadPracticeSettings();
    } catch (e) { toast(e.message, 'danger'); }
  },

  setPracticeSubject(subjectId) {
    this._practiceSubject = Number(subjectId) || 1;
    this._setSubjectTab('practice-subject-tabs', this._practiceSubject);
    this.renderPracticeAttempts();
  },

  async loadPracticeAttempts() {
    try {
      this._practiceAttemptsCache = await API.get('/admin/practice/attempts');
      this.renderPracticeAttempts();
    } catch (e) { toast(e.message, 'danger'); }
  },

  renderPracticeAttempts() {
    const all = this._practiceAttemptsCache || [];
    const c1 = all.filter(a => Number(a.exam_id || 1) === 1).length;
    const c2 = all.filter(a => Number(a.exam_id || 1) === 2).length;
    if (el('practice-count-1')) el('practice-count-1').textContent = c1;
    if (el('practice-count-2')) el('practice-count-2').textContent = c2;

    const tbody = el('practice-attempts-tbody');
    if (!tbody) return;
    const attempts = all.filter(a => Number(a.exam_id || 1) === this._practiceSubject);

    if (!attempts.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="text-muted text-center" style="padding:2rem">لا توجد محاولات مراجعة في هذا القسم بعد</td></tr>';
      return;
    }

    tbody.innerHTML = attempts.map((a, i) => {
      let qCount = 0;
      try { qCount = (JSON.parse(a.questions_snapshot || '[]')).length; } catch {}
      const submitted = a.status === 'submitted';
      const examLabel = EXAM_SHORT_LABELS[a.exam_id] || a.exam_title || '—';
      return `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${escapeHtml(a.full_name)}</strong></td>
          <td><span class="badge ${a.exam_id === 2 ? 'badge-primary' : 'badge-gray'}">${escapeHtml(examLabel)}</span></td>
          <td>${qCount}</td>
          <td>${submitted ? `<strong>${a.score} / ${a.total_possible}</strong>` : '—'}</td>
          <td>${submitted ? '<span class="badge badge-success">مكتمل</span>' : '<span class="badge badge-warning">قيد المراجعة</span>'}</td>
          <td>${formatDate(a.started_at)}</td>
          <td>${formatDate(a.submitted_at)}</td>
          <td>
            <button class="btn btn-outline btn-sm" onclick="Admin.viewPracticeAttempt(${a.id})">عرض</button>
            <button class="btn btn-danger btn-sm" onclick="Admin.deletePracticeAttempt(${a.id})">حذف</button>
          </td>
        </tr>
      `;
    }).join('');
  },

  async viewPracticeAttempt(id) {
    try {
      const data = await API.get(`/admin/practice/attempts/${id}`);
      const body = el('attempt-detail-body');
      let qCount = 0;
      try { qCount = (JSON.parse(data.questions_snapshot || '[]')).length; } catch {}
      body.innerHTML = `
        <div class="result-stats" style="margin-bottom:1rem">
          <div class="stat-box"><div class="stat-num">${data.status === 'submitted' ? data.score : '—'}</div><div class="stat-label">العلامة</div></div>
          <div class="stat-box"><div class="stat-num">${data.total_possible}</div><div class="stat-label">من</div></div>
          <div class="stat-box"><div class="stat-num">${qCount}</div><div class="stat-label">عدد الأسئلة</div></div>
          <div class="stat-box"><div class="stat-num">${data.status === 'submitted' ? 'مكتمل' : 'جارٍ'}</div><div class="stat-label">الحالة</div></div>
        </div>
        <p><strong>الطالب:</strong> ${escapeHtml(data.full_name)}</p>
        <p><strong>القسم:</strong> ${escapeHtml(data.exam_title || EXAM_SHORT_LABELS[data.exam_id] || '')}</p>
        <p><strong>بدأ في:</strong> ${formatDate(data.started_at)}</p>
        <p><strong>سُلِّم في:</strong> ${formatDate(data.submitted_at)}</p>
        <hr style="margin:1rem 0;border-color:var(--gray-100)">
        <h4 style="margin-bottom:.75rem">📖 مراجعة الأسئلة والإجابات</h4>
        <div id="practice-detail-review"></div>
      `;
      renderReviewInto(el('practice-detail-review'), data.questions || []);
      openModal('modal-attempt-detail');
    } catch (e) { toast(e.message, 'danger'); }
  },

  async deletePracticeAttempt(id) {
    if (!confirm('هل تريد حذف محاولة المراجعة هذه نهائياً؟')) return;
    try {
      await API.del(`/admin/practice/attempts/${id}`);
      toast('تم حذف محاولة المراجعة', 'success');
      this.loadPracticeAttempts();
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

// ══════════════════════════════════════════════════════════
// LEADERBOARD & TOP 10 PAGES (/ranking, /top10)
// ══════════════════════════════════════════════════════════
const Leaderboard = {
  _rankingItems: [],
  _rankingBound: false,
  _top10Bound: false,

  _formatDuration(sec) {
    if (sec === null || sec === undefined || Number.isNaN(sec)) return '—';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m} د ${s} ث` : `${s} ث`;
  },

  _barClass(pct) {
    if (pct >= 75) return 'high';
    if (pct >= 50) return 'mid';
    return 'low';
  },

  _rankBadge(rank) {
    if (rank === 1) return '<span class="rank-pill rank-1">🥇 1</span>';
    if (rank === 2) return '<span class="rank-pill rank-2">🥈 2</span>';
    if (rank === 3) return '<span class="rank-pill rank-3">🥉 3</span>';
    return `<span class="rank-pill">${rank}</span>`;
  },

  _populateExamSelect(selectEl, exams, currentValue) {
    if (!selectEl) return;
    const prev = currentValue || selectEl.value || 'all';
    selectEl.innerHTML = '<option value="all">جميع المواد</option>' +
      (exams || []).map(e => `<option value="${e.id}">${escapeHtml(e.title)}</option>`).join('');
    selectEl.value = Array.from(selectEl.options).some(o => o.value === String(prev)) ? String(prev) : 'all';
  },

  async initRanking() {
    document.title = 'ترتيب المتربصين — الفرض التقييمي والمراجعة';
    showPage('page-ranking');
    if (!this._rankingBound) {
      this._rankingBound = true;
      el('ranking-type-select').addEventListener('change', () => this.loadRanking());
      el('ranking-exam-select').addEventListener('change', () => this.loadRanking());
      el('btn-ranking-refresh').addEventListener('click', () => this.loadRanking());
      el('ranking-search').addEventListener('input', () => this._renderRankingTable());
    }
    await this.loadRanking();
  },

  async loadRanking() {
    const type = el('ranking-type-select').value || 'exam';
    const examId = el('ranking-exam-select').value || 'all';
    const tbody = el('ranking-table-body');
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted" style="padding:2rem">جارٍ تحميل الترتيب...</td></tr>';

    try {
      const data = await API.get(`/leaderboard?type=${encodeURIComponent(type)}&exam_id=${encodeURIComponent(examId)}`);
      this._populateExamSelect(el('ranking-exam-select'), data.exams, examId);
      this._rankingItems = data.items || [];
      this._renderRankingSummary(data);
      this._renderRankingTable();
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-danger" style="padding:2rem">${escapeHtml(e.message)}</td></tr>`;
    }
  },

  _renderRankingSummary(data) {
    const items = data.items || [];
    const total = items.length;
    const topPct = total ? items[0].percentage : 0;
    const avgPct = total ? Math.round((items.reduce((s, x) => s + x.percentage, 0) / total) * 10) / 10 : 0;
    const modeLabel = data.type === 'practice' ? 'المراجعة' : 'الفرض التقييمي';

    el('ranking-summary').innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${total}</div>
        <div class="stat-label">عدد المتربصين (${modeLabel})</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${topPct}%</div>
        <div class="stat-label">أعلى نسبة مئوية</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${avgPct}%</div>
        <div class="stat-label">متوسط النسبة المئوية</div>
      </div>
    `;
  },

  _renderRankingTable() {
    const query = (el('ranking-search').value || '').trim().toLowerCase();
    const tbody = el('ranking-table-body');
    const filtered = query
      ? this._rankingItems.filter(x => (x.full_name || '').toLowerCase().includes(query))
      : this._rankingItems;

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted" style="padding:2rem">لا توجد نتائج مطابقة حالياً</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(item => `
      <tr>
        <td>${this._rankBadge(item.rank)}</td>
        <td><strong>${escapeHtml(item.full_name)}</strong></td>
        <td>${escapeHtml(item.exam_title || EXAM_SHORT_LABELS[item.exam_id] || '—')}</td>
        <td><strong>${item.score}</strong> / ${item.total_possible}</td>
        <td>
          <div class="score-bar-wrap">
            <div class="score-bar-track">
              <div class="score-bar-fill ${this._barClass(item.percentage)}" style="width:${Math.min(100, item.percentage)}%"></div>
            </div>
            <span><strong>${item.percentage}%</strong></span>
          </div>
        </td>
        <td>${item.attempts_count}</td>
        <td>${this._formatDuration(item.duration_seconds)}</td>
        <td class="text-muted" style="font-size:.82rem">${formatDate(item.submitted_at)}</td>
      </tr>
    `).join('');
  },

  async initTop10() {
    document.title = 'أفضل 10 متربصين — Top 10';
    showPage('page-top10');
    if (!this._top10Bound) {
      this._top10Bound = true;
      el('top10-type-select').addEventListener('change', () => this.loadTop10());
      el('top10-exam-select').addEventListener('change', () => this.loadTop10());
      el('btn-top10-refresh').addEventListener('click', () => this.loadTop10());
    }
    await this.loadTop10();
  },

  async loadTop10() {
    const type = el('top10-type-select').value || 'exam';
    const examId = el('top10-exam-select').value || 'all';
    const container = el('top10-content');
    container.innerHTML = '<div class="loading"><div class="spinner"></div> جارٍ تحميل لوحة الشرف...</div>';

    try {
      const data = await API.get(`/leaderboard?type=${encodeURIComponent(type)}&exam_id=${encodeURIComponent(examId)}&limit=10`);
      this._populateExamSelect(el('top10-exam-select'), data.exams, examId);
      const items = data.items || [];

      if (!items.length) {
        container.innerHTML = '<div class="card text-center text-muted" style="padding:2.5rem">لا توجد محاولات مسلّمة في هذا القسم بعد.</div>';
        return;
      }

      const top3 = items.slice(0, 3);
      // Display podium order on desktop: #2, #1, #3
      const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
      const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

      const podiumHtml = `
        <div class="podium-grid">
          ${podiumOrder.map(item => `
            <div class="podium-card podium-${item.rank}">
              <div class="podium-medal">${medals[item.rank]}</div>
              <div class="rank-pill rank-${item.rank}">المركز ${item.rank}</div>
              <div class="podium-name">${escapeHtml(item.full_name)}</div>
              <div class="podium-subject">${escapeHtml(item.exam_title || EXAM_SHORT_LABELS[item.exam_id] || '')}</div>
              <div class="podium-score">${item.percentage}%</div>
              <div class="text-muted" style="font-size:.85rem">${item.score} / ${item.total_possible} • ${this._formatDuration(item.duration_seconds)}</div>
            </div>
          `).join('')}
        </div>
      `;

      const rest = items.slice(3);
      const restHtml = rest.length ? `
        <div class="top10-list">
          ${rest.map(item => `
            <div class="top10-row">
              <div>${this._rankBadge(item.rank)}</div>
              <div class="top10-row-info">
                <div class="top10-row-name">${escapeHtml(item.full_name)}</div>
                <div class="top10-row-meta">${escapeHtml(item.exam_title || EXAM_SHORT_LABELS[item.exam_id] || '')} • ${this._formatDuration(item.duration_seconds)}</div>
              </div>
              <div class="score-bar-wrap" style="min-width:150px">
                <div class="score-bar-track">
                  <div class="score-bar-fill ${this._barClass(item.percentage)}" style="width:${Math.min(100, item.percentage)}%"></div>
                </div>
                <span><strong>${item.percentage}%</strong></span>
              </div>
              <div class="top10-row-score">${item.score} / ${item.total_possible}</div>
            </div>
          `).join('')}
        </div>
      ` : '';

      container.innerHTML = podiumHtml + restHtml;
    } catch (e) {
      container.innerHTML = `<div class="alert alert-danger">${escapeHtml(e.message)}</div>`;
    }
  },
};

// Expose to global scope
window.App         = App;
window.Admin       = Admin;
window.Practice    = Practice;
window.Leaderboard = Leaderboard;

// ── Bootstrap ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
