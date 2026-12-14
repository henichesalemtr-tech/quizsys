-- Cloudflare D1 Schema for quizsys

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student',
  default_exam_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS question_bank (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  type TEXT NOT NULL,
  question_text TEXT NOT NULL,
  options TEXT,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  image_path TEXT,
  points INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS exams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  instructions TEXT,
  total_questions INTEGER DEFAULT 20,
  total_points INTEGER DEFAULT 20,
  time_limit_minutes INTEGER DEFAULT 0,
  violation_penalty INTEGER DEFAULT 1,
  violation_timeout_seconds INTEGER DEFAULT 5,
  allow_retry INTEGER DEFAULT 1,
  show_answers_after INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  exam_id INTEGER NOT NULL REFERENCES exams(id),
  attempt_number INTEGER DEFAULT 1,
  questions_snapshot TEXT NOT NULL,
  answers TEXT DEFAULT '{}',
  score REAL DEFAULT 0,
  total_possible REAL DEFAULT 20,
  violations INTEGER DEFAULT 0,
  status TEXT DEFAULT 'in_progress',
  started_at TEXT DEFAULT (datetime('now')),
  submitted_at TEXT,
  graded_at TEXT
);

CREATE TABLE IF NOT EXISTS violations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL REFERENCES attempts(id),
  question_id INTEGER,
  violation_type TEXT NOT NULL,
  duration_seconds REAL,
  penalized INTEGER DEFAULT 1,
  recorded_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS exam_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS student_invites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  exam_id INTEGER NOT NULL DEFAULT 1 REFERENCES exams(id),
  created_by INTEGER REFERENCES users(id),
  claimed_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS practice_attempts (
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
);

CREATE INDEX IF NOT EXISTS idx_attempts_user_exam_status ON attempts(user_id, exam_id, status);
CREATE INDEX IF NOT EXISTS idx_violations_attempt_q_pen ON violations(attempt_id, question_id, penalized);
CREATE INDEX IF NOT EXISTS idx_qbank_prog_diff_active ON question_bank(program, difficulty, is_active);
CREATE INDEX IF NOT EXISTS idx_practice_exam_status ON practice_attempts(exam_id, status);

INSERT OR IGNORE INTO exam_settings (key, value) VALUES
  ('practice_enabled_1', '1'),
  ('practice_enabled_2', '1'),
  ('practice_limit_1', '0'),
  ('practice_limit_2', '0');
