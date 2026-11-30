/**
 * Violations route — record tab-switch / focus-loss events
 */

const express = require('express');
const router = express.Router();
const db = require('../middleware/db');
const { authenticate } = require('../middleware/auth');

// POST /api/violations/record
router.post('/record', authenticate, (req, res) => {
  const { attempt_id, question_id, violation_type, duration_seconds } = req.body;

  const recordTx = db.transaction(() => {
    const attempt = db.prepare(
      "SELECT * FROM attempts WHERE id=? AND user_id=? AND status='in_progress'"
    ).get(attempt_id, req.user.id);

    if (!attempt) return { status: 404, error: 'لم يتم العثور على المحاولة' };

    const exam = db.prepare('SELECT * FROM exams WHERE id=1').get();
    const minDuration = exam ? exam.violation_timeout_seconds : 5;
    const penalized = duration_seconds >= minDuration ? 1 : 0;

    db.prepare(`
      INSERT INTO violations (attempt_id, question_id, violation_type, duration_seconds, penalized)
      VALUES (?, ?, ?, ?, ?)
    `).run(attempt_id, question_id || null, violation_type, duration_seconds, penalized);

    if (penalized) {
      db.prepare('UPDATE attempts SET violations = violations + 1 WHERE id=?').run(attempt_id);
      if (question_id) {
        const answers = JSON.parse(attempt.answers || '{}');
        if (answers[question_id] !== undefined) {
          delete answers[question_id];
          db.prepare('UPDATE attempts SET answers=? WHERE id=?').run(JSON.stringify(answers), attempt_id);
        }
      }
    }

    const updated = db.prepare('SELECT violations FROM attempts WHERE id=?').get(attempt_id);
    return { status: 200, penalized, total: updated.violations };
  });

  const outcome = recordTx();
  if (outcome.status !== 200) return res.status(outcome.status).json({ error: outcome.error });

  res.json({
    recorded: true,
    penalized: outcome.penalized,
    total_violations: outcome.total,
    message: outcome.penalized
      ? `تم تسجيل مخالفة. إجمالي المخالفات: ${outcome.total}`
      : 'تم تسجيل غياب قصير دون عقوبة'
  });
});

// GET /api/violations/attempt/:id
router.get('/attempt/:id', authenticate, (req, res) => {
  const attempt = db.prepare('SELECT * FROM attempts WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!attempt) return res.status(404).json({ error: 'لم يتم العثور على المحاولة' });

  const violations = db.prepare('SELECT * FROM violations WHERE attempt_id=? ORDER BY recorded_at').all(req.params.id);
  res.json({ violations, total: attempt.violations });
});

module.exports = router;
