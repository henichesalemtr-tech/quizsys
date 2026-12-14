-- ========================================================
-- Arabic Microsoft Office Quiz - Database Schema
-- نظام الاختبار الإلكتروني لمهارات Microsoft Office
-- ========================================================

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student', -- 'admin' | 'student'
  default_exam_id INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS question_bank (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program TEXT NOT NULL,         -- 'word' | 'powerpoint' | 'excel'
  difficulty TEXT NOT NULL,      -- 'easy' | 'medium' | 'hard'
  type TEXT NOT NULL,            -- 'mcq' | 'multi' | 'truefalse' | 'short' | 'order' | 'match' | 'scenario'
  question_text TEXT NOT NULL,
  options TEXT,                  -- JSON array of option objects
  correct_answer TEXT NOT NULL,  -- JSON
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
  time_limit_minutes INTEGER DEFAULT 0,  -- 0 = no limit
  violation_penalty INTEGER DEFAULT 1,   -- points deducted per violation
  violation_timeout_seconds INTEGER DEFAULT 5,
  allow_retry INTEGER DEFAULT 0,
  show_answers_after INTEGER DEFAULT 1,  -- 0=never,1=after correction,2=immediately
  is_active INTEGER DEFAULT 1,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  exam_id INTEGER NOT NULL REFERENCES exams(id),
  attempt_number INTEGER DEFAULT 1,
  questions_snapshot TEXT NOT NULL,  -- JSON: array of selected question ids + options
  answers TEXT DEFAULT '{}',         -- JSON: {question_id: answer}
  score REAL DEFAULT 0,
  total_possible REAL DEFAULT 20,
  violations INTEGER DEFAULT 0,
  status TEXT DEFAULT 'in_progress', -- 'in_progress' | 'submitted' | 'graded' | 'cancelled'
  started_at TEXT DEFAULT (datetime('now')),
  submitted_at TEXT,
  graded_at TEXT
);

CREATE TABLE IF NOT EXISTS violations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL REFERENCES attempts(id),
  question_id INTEGER,
  violation_type TEXT NOT NULL,   -- 'tab_switch' | 'window_blur' | 'focus_lost'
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

-- Open practice portal attempts (no account required)
CREATE TABLE IF NOT EXISTS practice_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  exam_id INTEGER NOT NULL DEFAULT 1 REFERENCES exams(id),
  questions_snapshot TEXT NOT NULL,
  answers TEXT DEFAULT '{}',
  score REAL DEFAULT 0,
  total_possible REAL DEFAULT 0,
  status TEXT DEFAULT 'in_progress', -- 'in_progress' | 'submitted'
  started_at TEXT DEFAULT (datetime('now')),
  submitted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_practice_exam_status ON practice_attempts(exam_id, status);

-- Default settings
INSERT OR IGNORE INTO exam_settings (key, value) VALUES
  ('allow_retry_global', '0'),
  ('answers_visible', '0'),
  ('maintenance_mode', '0'),
  ('practice_enabled_1', '1'),
  ('practice_enabled_2', '1'),
  ('practice_limit_1', '0'),
  ('practice_limit_2', '0');

-- Default admin account (password: admin123)
INSERT OR IGNORE INTO users (username, password_hash, full_name, role) VALUES
  ('admin', '$2a$10$placeholder_will_be_replaced_by_seed', 'مدير النظام', 'admin');
