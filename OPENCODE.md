# QuizSys — Project Handoff & Architecture Guide for OpenCode

This document provides complete context for **QuizSys** (`arabic-office-quiz`), an Arabic RTL electronic exam and assessment platform supporting **two subjects**:
1. **المكتبيات (Microsoft Office Skills)** — `exam_id = 1` (`word`, `powerpoint`, `excel`)
2. **أنظمة التشغيل ونظام الملفات (Operating Systems & File Systems)** — `exam_id = 2` (`os_intro`, `file_system`)

The project runs in **two synchronized environments**:
- **Local Development:** Node.js + Express + SQLite (`better-sqlite3`)
- **Production (Cloudflare Workers):** Cloudflare Workers + Cloudflare D1 (`quizsys-db`) + Workers Static Assets (`./public`)

Live URL: `https://quizsys.heniche-salem.workers.dev`

---

## 1. Repository Structure

```text
d:\Coding\Quiz\
├── server.js                 # Express entrypoint (local dev, port 3000)
├── wrangler.toml             # Cloudflare Workers & D1 configuration (name: quizsys)
├── package.json              # Scripts: start, dev, seed, setup, cf:dev, cf:deploy
├── .env                      # Local env vars (PORT, JWT_SECRET, etc.)
├── middleware/
│   ├── auth.js               # JWT sign/verify + authMiddleware + adminMiddleware
│   └── db.js                 # SQLite connection (database/quiz.db) + safe migrations
├── routes/                   # Express API routes (local backend)
│   ├── auth.js               # Login, register, /me, change-password, invite registration
│   ├── exam.js               # public-info, check, info, start, answer, submit, result, my-attempts
│   ├── practice.js           # Open practice portal (no account): info, start, answer, submit, result
│   ├── admin.js              # stats, students, invites (+qr-sheet), attempts, questions (+JSON import), practice admin, settings, export CSV
│   └── violations.js         # Proctoring violation recording
├── worker/                   # Cloudflare Workers backend (mirrors routes/* for D1)
│   ├── index.js              # Single-file Worker fetch handler (D1 + WebCrypto PBKDF2/HMAC + ASSETS)
│   ├── schema-d1.sql         # D1 SQLite schema
│   ├── seed-d1.sql           # Initial D1 seed
│   ├── seed_os_100.sql       # Idempotent D1 seed: 100 OS/File System questions
│   └── dist/                 # Bundled worker artifacts
├── database/
│   ├── quiz.db               # Local SQLite database
│   ├── schema.sql            # Local SQLite schema
│   ├── seed.js               # Seeds Exam #1 (Office) & default admin
│   ├── seed_os.js            # Seeds Exam #2 (OS & File Systems) + 100 questions
│   └── seed_os_extra.js      # 60 extra OS/File System questions (race conditions, processes, storage)
└── public/                   # Frontend SPA (served by Express & Cloudflare ASSETS)
    ├── index.html            # All SPA pages & modals (RTL Arabic)
    ├── css/style.css         # Stylesheet (IBM Plex Sans Arabic, RTL, badges, subject-tabs)
    └── js/app.js             # Frontend logic: Router, API client, Auth, Exam, Proctoring, Admin
```

> **Important Dual-Backend Rule:**
> Any backend API change or schema change MUST be implemented in **both**:
> 1. Express routes (`routes/*.js`) + `middleware/db.js` / `database/schema.sql`
> 2. Cloudflare Worker (`worker/index.js`) + `worker/schema-d1.sql`

---

## 2. Database Schema & Question Format

### Tables (`database/schema.sql` & `worker/schema-d1.sql`)
- `users`: `id`, `username`, `password_hash`, `full_name`, `role` (`'admin' | 'student'`), `default_exam_id` (`1 | 2`), `created_at`, `is_active`
- `question_bank`: `id`, `program`, `difficulty` (`'easy' | 'medium' | 'hard'`), `type`, `question_text`, `options` (JSON), `correct_answer` (JSON), `explanation`, `image_path`, `points`, `is_active`, `created_at`
- `exams`: `id`, `title`, `instructions`, `total_questions`, `total_points`, `time_limit_minutes`, `violation_penalty`, `violation_timeout_seconds`, `allow_retry`, `show_answers_after`, `is_active`, `created_by`, `created_at`
- `attempts`: `id`, `user_id`, `exam_id`, `attempt_number`, `questions_snapshot` (JSON), `answers` (JSON), `score`, `total_possible`, `violations`, `status` (`'in_progress' | 'submitted' | 'graded' | 'cancelled'`), `started_at`, `submitted_at`, `graded_at`
- `violations`: `id`, `attempt_id`, `question_id`, `violation_type`, `duration_seconds`, `penalized`, `recorded_at`
- `practice_attempts`: `id`, `full_name`, `exam_id`, `questions_snapshot` (JSON), `answers` (JSON), `score`, `total_possible`, `status` (`'in_progress' | 'submitted'`), `started_at`, `submitted_at` — open practice portal only, completely separate from official `attempts`
- `exam_settings`: `key` (`'allow_retry_global'`, `'answers_visible'`, `'maintenance_mode'`, `'practice_enabled_1'`, `'practice_enabled_2'`, `'practice_limit_1'`, `'practice_limit_2'`), `value`
- `student_invites`: `id`, `username`, `exam_id`, `created_by`, `claimed_at`, `created_at`

### Question Types & `program` Values
- **Subject 1 (`exam_id = 1`, المكتبيات):** `program` in `['word', 'powerpoint', 'excel']` (selection in exam: 7 Word, 6 PowerPoint, 7 Excel = 20 questions).
- **Subject 2 (`exam_id = 2`, نظام التشغيل):** `program` in `['os_intro', 'file_system']`. Active bank: **100 questions** (50 `os_intro` + 50 `file_system`), including a 15-question Race Conditions & synchronization set under `os_intro`. The official exam selects 20 of them; `/test` practice shows all active 100.
- **Question `type` values:**
  - `mcq` — single choice (`options`: `[{id, text}]`, `correct_answer`: `"a"`)
  - `multi` — multiple choice (`options`: `[{id, text}]`, `correct_answer`: `["a","b"]`)
  - `truefalse` — true/false (`options`: `[{id, text}]`, `correct_answer`: `"true" | "false"`)
  - `short` — short text (`options`: `null`, `correct_answer`: `"text"` or `["text1", "text2"]`)
  - `order` — step ordering (`options`: `[{id, text}]`, `correct_answer`: `["id1", "id2", ...]`)
  - `match` — matching pairs (`options`: `{items: [{id, text}], matches: [{id, text}]}`, `correct_answer`: `{itemId: matchId}`; legacy `{left, right}` is also accepted by import/UI)
  - `scenario` — scenario single choice (`options`: `[{id, text}]`, `correct_answer`: `"a"`)

---

## 3. Existing Frontend & Routing (`public/js/app.js` & `public/index.html`)

- **SPA Routing:** Handled in `public/js/app.js` (with `not_found_handling = "single-page-application"` in `wrangler.toml`):
  - `/` → Landing page (`#page-landing`)
  - `/test` → Open practice portal (`#page-practice`): name + subject → practice exam → result/review/PDF
  - `/login` → Student login (`#page-login`)
  - `/admin-sa` → Admin login & dashboard (`#page-admin`)
  - `/<username>` → Student invite registration/login page (`#page-invite`), which directly calls `routeAfterLogin({ directStart: true })` to start the exam for the invite's `exam_id`.
- **Admin Dashboard (`#page-admin`):**
  - Tabs: Overview, Students, Invites, Attempts, Questions, Practice Portal, Violations, Settings.
  - Sub-tabs (`subject-tabs` in `public/css/style.css`): Invites, Attempts, Questions, and Practice attempts are split into two subject sub-tabs (**المكتبيات** `1` vs **نظام التشغيل** `2`).
  - Questions panel includes a collapsible **JSON import** card (file upload / paste, sample template download, per-question error report).
  - Practice panel manages practice settings (enable per subject + question limit, `0` = all), lists practice attempts, and opens a full review modal.
- **Admin Credentials:** `username: admin` (password was updated to `Salem2008` in live DB; check local DB/seed if resetting locally).
- **Ordering Questions:** Use the shared `buildAnswerUI()` helper with numbered position badges, up/down arrow buttons (`▲`/`▼`), and a position `<select>` — no drag-and-drop. The same helper is used by the official exam (`App._buildOptions`) and `/test` (`Practice`).
- **Shared result review:** `buildReviewCard()` / `renderReviewInto()` render score review for student exams, practice, and admin attempt details.

---

## 4. Cloudflare Deployment Details (`wrangler.toml`)

- **Worker name:** `quizsys`
- **D1 Database:** `quizsys-db` (`database_id = "dfd1a057-5d42-4faf-a737-811baa856df8"`)
- **Assets config:** `directory = "./public"`, `not_found_handling = "single-page-application"`, `run_worker_first = ["/api/*"]`
- **Password hashing compatibility:** `worker/index.js` supports both legacy `bcryptjs` hashes (`$2a$/$2b$`) and WebCrypto `pbkdf2:<salt>:<hash>` hashes.
- **Note on PowerShell:** On this Windows machine, `npx.ps1` is blocked by execution policy; use `cmd /c npx wrangler ...` or `wrangler` via `cmd /c`. If `wrangler login` is needed, authenticate first, or deploy via Cloudflare API.

---

## 5. Implemented Features (Practice Portal, JSON Import, Non-Drag Ordering)

### A. Open Practice / Self-Test Portal (`/test`) + Separate Admin Section
- **Public route:** `GET /test` (SPA) → no invite and no password. Student enters full name, picks a subject, and answers all active questions (or an admin-configured limit).
- **API (`routes/practice.js` + `worker/index.js`):**
  - `GET /api/practice/info` — subjects, availability, active question counts, limits
  - `POST /api/practice/start` — creates `practice_attempts` row + 6h JWT `{ pid, exam_id, scope: 'practice' }`
  - `PATCH /api/practice/answer` — autosave one answer (token-bound to attempt)
  - `POST /api/practice/submit` — grades with `points` weighting, returns model answers + explanations
  - `GET /api/practice/result/:id` — reload submitted result
- **Grading:** practice scores use each question's `points`; `total_possible` = sum of points in the snapshot (official exam grading is unaffected).
- **Result page:** score summary, correct/wrong counts, grade, full review cards with student answer vs model answer + explanation, and **تحميل الأسئلة على شكل PDF** (opens a print-ready RTL window with IBM Plex Sans Arabic and optional model answers).
- **Admin panel (`#panel-practice`):** enable/disable each subject, set per-subject question limit (`0` = all), activate/deactivate practice, view attempts per subject, open a full attempt review modal, delete attempts.
  - API: `GET/PATCH /api/admin/practice/settings`, `GET /api/admin/practice/attempts`, `GET/DELETE /api/admin/practice/attempts/:id`.
- **Schema:** `practice_attempts` table + `practice_*` keys in `exam_settings`, mirrored in `database/schema.sql`, `middleware/db.js`, and `worker/schema-d1.sql`; the Worker also lazily bootstraps them via `ensurePracticeSchema()` so a live D1 DB works without manual migration.

### B. Import Questions via JSON File
- **UI:** Questions panel → collapsible import card; can upload `.json` or paste an array. Includes format hint, downloadable sample template (`Admin.downloadQuestionTemplate()`), per-question validation errors, and imported/skipped totals.
- **API:** `POST /api/admin/questions/import` in both `routes/admin.js` and `worker/index.js`.
  - Accepts a raw array or `{ questions: [...] }`; max 500 questions per request.
  - Validates `program`, `difficulty`, `type`, `question_text`, `options`, `correct_answer`, `points` and all type-specific rules (including `order` covering all options and `match` item/match ids).
  - Returns `{ imported, skipped, total, errors, message }`.
- **DB:** inserted directly into `question_bank` with `is_active` respected (`false`/`0` disables).

### C. Ordering Without Drag-and-Drop
- `enableDragSort` was removed. `buildAnswerUI()` now renders each `order` item with:
  - a numbered position badge,
  - **▲ / ▼** move-up/move-down buttons (disabled at edges),
  - a **position selector** (`1..N`) to jump directly to a position.
- Works on desktop, touchscreens, and mobile; used by both the official exam and `/test`.
- `escapeHtml`, `formatAnswerValue`, `buildAnswerUI`, `buildReviewCard`, and `renderReviewInto` are shared helpers replacing duplicated exam/practice rendering code.

### Testing Notes
- Validated locally against Express/SQLite (practice flow, admin review/delete, settings persistence, JSON import with mixed valid/invalid rows, PDF HTML generation, order controls in both exam and practice).
- OS question bank expanded to **100 active questions** (50 `os_intro` + 50 `file_system`), including 15 Race Condition / synchronization questions. The official exam still draws 20; `/test` shows all 100.
- `worker/seed_os_100.sql` is an idempotent D1 seed (inserts only missing questions by `program + question_text`). Apply it after authenticating Wrangler:
  `cmd /c npx wrangler d1 execute quizsys-db --remote --yes --file=worker/seed_os_100.sql`
- Deploy still required for production: `cmd /c npx wrangler deploy` (Worker + assets). D1 will self-bootstrap practice tables/settings on first practice/admin request.
