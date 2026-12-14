/**
 * Database connection singleton
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../database/quiz.db');

// Ensure database directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('busy_timeout = 10000');
db.pragma('foreign_keys = ON');

// Ensure student_invites table & performance indexes exist
db.exec(`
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
`);

// Safe migrations for multi-exam support
const userCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
if (!userCols.includes('default_exam_id')) {
  db.exec('ALTER TABLE users ADD COLUMN default_exam_id INTEGER NOT NULL DEFAULT 1');
}
const invCols = db.prepare("PRAGMA table_info(student_invites)").all().map(c => c.name);
if (!invCols.includes('exam_id')) {
  db.exec('ALTER TABLE student_invites ADD COLUMN exam_id INTEGER NOT NULL DEFAULT 1');
}

module.exports = db;
