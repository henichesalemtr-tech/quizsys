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
  CREATE TABLE IF NOT EXISTS student_invites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    created_by INTEGER REFERENCES users(id),
    claimed_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_attempts_user_exam_status ON attempts(user_id, exam_id, status);
  CREATE INDEX IF NOT EXISTS idx_violations_attempt_q_pen ON violations(attempt_id, question_id, penalized);
  CREATE INDEX IF NOT EXISTS idx_qbank_prog_diff_active ON question_bank(program, difficulty, is_active);
`);

module.exports = db;
