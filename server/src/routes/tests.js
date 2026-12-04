import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { awardXp } from '../utils/gamification.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const { courseId } = req.query;

  let sql = `
    SELECT wt.*, c.title as course_title, c.slug as course_slug, c.language_tag
    FROM weekly_tests wt
    JOIN courses c ON c.id = wt.course_id
  `;
  const params = [];
  if (courseId) {
    sql += ' WHERE wt.course_id = ?';
    params.push(Number(courseId));
  }
  sql += ' ORDER BY wt.week_number ASC, wt.id DESC';

  const tests = db.prepare(sql).all(...params).map((t) => {
    const questions = JSON.parse(t.questions_json || '[]');
    const submission = db
      .prepare('SELECT * FROM test_submissions WHERE test_id = ? AND student_id = ?')
      .get(t.id, req.user.id);

    // Strip correctIndex for students who haven't submitted yet
    const safeQuestions =
      req.user.role === 'student' && !submission
        ? questions.map(({ correctIndex: _, expectedKeywords: __, ...q }) => q)
        : questions;

    return {
      ...t,
      questions: safeQuestions,
      submission: submission
        ? { ...submission, answers: JSON.parse(submission.answers_json || '{}') }
        : null,
    };
  });

  res.json({ tests });
});

router.get('/history/me', requireAuth, (req, res) => {
  const db = getDb();
  const history = db
    .prepare(`
      SELECT ts.*, wt.title as test_title, wt.week_number, wt.passing_score, c.title as course_title
      FROM test_submissions ts
      JOIN weekly_tests wt ON wt.id = ts.test_id
      JOIN courses c ON c.id = wt.course_id
      WHERE ts.student_id = ?
      ORDER BY ts.submitted_at DESC
    `)
    .all(req.user.id);
  res.json({ history });
});

router.post('/', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const {
    course_id,
    week_number = 1,
    title,
    description = '',
    duration_minutes = 30,
    passing_score = 60,
    questions = [],
    scheduled_date,
  } = req.body || {};

  if (!course_id || !title || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: 'course_id, title, and at least one question are required.' });
  }

  const db = getDb();
  const resInsert = db
    .prepare(`
      INSERT INTO weekly_tests (course_id, week_number, title, description, duration_minutes, passing_score, questions_json, scheduled_date, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      Number(course_id),
      Number(week_number),
      title.trim(),
      description.trim(),
      Number(duration_minutes),
      Number(passing_score),
      JSON.stringify(questions),
      scheduled_date || new Date().toISOString().slice(0, 10),
      req.user.id
    );

  const created = db.prepare('SELECT * FROM weekly_tests WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({ test: { ...created, questions } });
});

router.post('/:id/submit', requireAuth, (req, res) => {
  const db = getDb();
  const testId = Number(req.params.id);
  const { answers = {} } = req.body || {};

  const test = db.prepare('SELECT * FROM weekly_tests WHERE id = ?').get(testId);
  if (!test) return res.status(404).json({ error: 'Test not found.' });

  const questions = JSON.parse(test.questions_json || '[]');
  let objectiveScore = 0;
  let programmingScore = 0;
  let maxScore = 0;
  const weakAreas = [];

  for (const q of questions) {
    const pts = Number(q.points || 25);
    maxScore += pts;
    const ans = answers[q.id];

    if (q.type === 'mcq' || q.type === 'true_false') {
      if (Number(ans) === Number(q.correctIndex)) {
        objectiveScore += pts;
      } else {
        weakAreas.push(q.prompt.slice(0, 60));
      }
    } else if (q.type === 'programming') {
      const code = String(ans || '').trim();
      const keywords = Array.isArray(q.expectedKeywords) ? q.expectedKeywords : [];
      if (code.length >= 15) {
        if (keywords.length === 0) {
          programmingScore += pts;
        } else {
          const matched = keywords.filter((kw) => code.toLowerCase().includes(kw.toLowerCase())).length;
          const ratio = matched / keywords.length;
          const earned = Math.round(pts * ratio);
          programmingScore += earned;
          if (ratio < 0.7) weakAreas.push('Programming logic / syntax');
        }
      } else {
        weakAreas.push('Incomplete programming solution');
      }
    }
  }

  const totalScore = objectiveScore + programmingScore;
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const passed = percentage >= test.passing_score ? 1 : 0;
  const feedback = passed
    ? 'Great job! You passed this weekly assessment.'
    : `Review recommended in: ${weakAreas.slice(0, 2).join('; ') || 'core concepts'}.`;

  db.prepare(`
    INSERT INTO test_submissions (test_id, student_id, answers_json, objective_score, programming_score, total_score, max_score, percentage, passed, feedback)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(test_id, student_id) DO UPDATE SET
      answers_json = excluded.answers_json,
      objective_score = excluded.objective_score,
      programming_score = excluded.programming_score,
      total_score = excluded.total_score,
      max_score = excluded.max_score,
      percentage = excluded.percentage,
      passed = excluded.passed,
      feedback = excluded.feedback,
      submitted_at = datetime('now')
  `).run(
    testId,
    req.user.id,
    JSON.stringify(answers),
    objectiveScore,
    programmingScore,
    totalScore,
    maxScore,
    percentage,
    passed,
    feedback
  );

  const submission = db
    .prepare('SELECT * FROM test_submissions WHERE test_id = ? AND student_id = ?')
    .get(testId, req.user.id);

  if (passed) awardXp(req.user.id, 40, 'test');
  res.json({ submission, weakAreas });
});

export default router;
