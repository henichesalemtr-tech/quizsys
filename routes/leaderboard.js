/**
 * Public Leaderboard & Top 10 routes
 *
 * GET /api/leaderboard?type=exam|practice&exam_id=all|1|2&limit=10
 */

const express = require('express');
const router = express.Router();
const db = require('../middleware/db');

function computeDurationSeconds(startedAt, submittedAt) {
  if (!startedAt || !submittedAt) return null;
  const start = new Date(String(startedAt).replace(' ', 'T') + (String(startedAt).includes('Z') ? '' : 'Z')).getTime();
  const end = new Date(String(submittedAt).replace(' ', 'T') + (String(submittedAt).includes('Z') ? '' : 'Z')).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.round((end - start) / 1000);
}

function compareEntries(a, b) {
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
      if (compareEntries(candidate, existing) < 0) {
        candidate.attempts_count = existing.attempts_count;
        bestByTrainee.set(key, candidate);
      }
    }
  }

  const sorted = Array.from(bestByTrainee.values()).sort(compareEntries);
  return sorted.map((item, idx) => ({ rank: idx + 1, ...item }));
}

router.get('/', (req, res) => {
  try {
    const type = req.query.type === 'practice' ? 'practice' : 'exam';
    const rawExamId = String(req.query.exam_id || 'all');
    const examId = /^\d+$/.test(rawExamId) ? parseInt(rawExamId, 10) : null;
    const limit = /^\d+$/.test(String(req.query.limit || '')) ? parseInt(req.query.limit, 10) : 0;

    const exams = db.prepare('SELECT id, title FROM exams WHERE is_active=1 ORDER BY id ASC').all();

    let rows = [];
    if (type === 'practice') {
      const tableExists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='practice_attempts'").get();
      if (tableExists) {
        const sql = examId
          ? `SELECT pa.id, pa.full_name, pa.exam_id, e.title as exam_title, pa.score, pa.total_possible, pa.started_at, pa.submitted_at
             FROM practice_attempts pa LEFT JOIN exams e ON e.id = pa.exam_id
             WHERE pa.status = 'submitted' AND pa.exam_id = ?`
          : `SELECT pa.id, pa.full_name, pa.exam_id, e.title as exam_title, pa.score, pa.total_possible, pa.started_at, pa.submitted_at
             FROM practice_attempts pa LEFT JOIN exams e ON e.id = pa.exam_id
             WHERE pa.status = 'submitted'`;
        rows = examId ? db.prepare(sql).all(examId) : db.prepare(sql).all();
      }
    } else {
      const sql = examId
        ? `SELECT a.id, a.user_id, u.full_name, a.exam_id, e.title as exam_title, a.score, a.total_possible, a.violations, a.started_at, a.submitted_at
           FROM attempts a JOIN users u ON u.id = a.user_id LEFT JOIN exams e ON e.id = a.exam_id
           WHERE a.status IN ('submitted','graded') AND u.role = 'student' AND a.exam_id = ?`
        : `SELECT a.id, a.user_id, u.full_name, a.exam_id, e.title as exam_title, a.score, a.total_possible, a.violations, a.started_at, a.submitted_at
           FROM attempts a JOIN users u ON u.id = a.user_id LEFT JOIN exams e ON e.id = a.exam_id
           WHERE a.status IN ('submitted','graded') AND u.role = 'student'`;
      rows = examId ? db.prepare(sql).all(examId) : db.prepare(sql).all();
    }

    const ranked = buildRankedList(rows, (r) =>
      type === 'practice'
        ? String(r.full_name || '').trim().toLowerCase()
        : String(r.user_id)
    );

    const items = limit > 0 ? ranked.slice(0, limit) : ranked;
    res.json({
      type,
      exam_id: examId ? String(examId) : 'all',
      exams,
      total_participants: ranked.length,
      items,
    });
  } catch (err) {
    console.error('Leaderboard error:', err);
    res.status(500).json({ error: 'تعذر تحميل الترتيب' });
  }
});

module.exports = router;
