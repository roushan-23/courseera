import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { awardXp } from '../utils/gamification.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const { courseId } = req.query;

  let sql = `
    SELECT a.*, c.title as course_title, c.slug as course_slug, c.language_tag
    FROM assignments a
    JOIN courses c ON c.id = a.course_id
  `;
  const params = [];
  if (courseId) {
    sql += ' WHERE a.course_id = ?';
    params.push(Number(courseId));
  }
  sql += ' ORDER BY a.week_number ASC, a.id DESC';

  const assignments = db.prepare(sql).all(...params).map((a) => {
    const submission =
      req.user.role === 'student'
        ? db
            .prepare('SELECT * FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?')
            .get(a.id, req.user.id)
        : null;
    return { ...a, submission };
  });

  res.json({ assignments });
});

// Instructor/Admin: list student submissions to grade
router.get('/submissions', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const db = getDb();
  const submissions = db
    .prepare(`
      SELECT asub.*, a.title as assignment_title, a.max_marks, c.title as course_title,
             u.name as student_name, u.email as student_email
      FROM assignment_submissions asub
      JOIN assignments a ON a.id = asub.assignment_id
      JOIN courses c ON c.id = a.course_id
      JOIN users u ON u.id = asub.student_id
      ORDER BY asub.submitted_at DESC
    `)
    .all();
  res.json({ submissions });
});

router.post('/', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const { course_id, week_number = 1, title, description, instructions = '', due_date, max_marks = 100 } =
    req.body || {};
  if (!course_id || !title || !description || !due_date) {
    return res.status(400).json({ error: 'course_id, title, description, and due_date are required.' });
  }

  const db = getDb();
  const resInsert = db
    .prepare(`
      INSERT INTO assignments (course_id, week_number, title, description, instructions, due_date, max_marks, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      Number(course_id),
      Number(week_number),
      title.trim(),
      description.trim(),
      instructions.trim(),
      due_date,
      Number(max_marks),
      req.user.id
    );

  const created = db.prepare('SELECT * FROM assignments WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({ assignment: created });
});

router.post('/:id/submit', requireAuth, (req, res) => {
  const db = getDb();
  const assignmentId = Number(req.params.id);
  const { submission_text = '', code_snippet = '', repo_or_link = '' } = req.body || {};

  if (!submission_text.trim() && !code_snippet.trim()) {
    return res.status(400).json({ error: 'Please provide an explanation or code snippet.' });
  }

  const assignment = db.prepare('SELECT * FROM assignments WHERE id = ?').get(assignmentId);
  if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });

  db.prepare(`
    INSERT INTO assignment_submissions (assignment_id, student_id, submission_text, code_snippet, repo_or_link, status)
    VALUES (?, ?, ?, ?, ?, 'submitted')
    ON CONFLICT(assignment_id, student_id) DO UPDATE SET
      submission_text = excluded.submission_text,
      code_snippet = excluded.code_snippet,
      repo_or_link = excluded.repo_or_link,
      status = 'submitted',
      submitted_at = datetime('now')
  `).run(assignmentId, req.user.id, submission_text.trim(), code_snippet, repo_or_link.trim());

  const submission = db
    .prepare('SELECT * FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?')
    .get(assignmentId, req.user.id);

  awardXp(req.user.id, 30, 'assignment');
  res.status(201).json({ submission });
});

router.patch('/submissions/:submissionId/grade', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const db = getDb();
  const submissionId = Number(req.params.submissionId);
  const { marks, feedback = '' } = req.body || {};

  if (marks === undefined || Number.isNaN(Number(marks))) {
    return res.status(400).json({ error: 'Valid numeric marks are required.' });
  }

  const sub = db.prepare('SELECT * FROM assignment_submissions WHERE id = ?').get(submissionId);
  if (!sub) return res.status(404).json({ error: 'Submission not found.' });

  db.prepare(`
    UPDATE assignment_submissions
    SET marks = ?, feedback = ?, status = 'graded', graded_at = datetime('now')
    WHERE id = ?
  `).run(Number(marks), feedback.trim(), submissionId);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (?, 'Assignment Graded', ?, 'assignment')
  `).run(sub.student_id, `Your assignment was graded: ${marks} marks. ${feedback ? 'Feedback: ' + feedback : ''}`);

  const updated = db.prepare('SELECT * FROM assignment_submissions WHERE id = ?').get(submissionId);
  res.json({ submission: updated });
});

export default router;
