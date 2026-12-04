import { Router } from 'express';
import { getDb } from '../db/database.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { awardXp } from '../utils/gamification.js';

const router = Router();

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const { courseId } = req.query;

  let sql = `
    SELECT lc.*, c.title as course_title, c.slug as course_slug, c.language_tag,
           u.name as instructor_name
    FROM live_classes lc
    JOIN courses c ON c.id = lc.course_id
    LEFT JOIN users u ON u.id = lc.instructor_id
  `;
  const params = [];
  if (courseId) {
    sql += ' WHERE lc.course_id = ?';
    params.push(Number(courseId));
  }
  sql += ' ORDER BY lc.scheduled_at DESC';

  const classes = db.prepare(sql).all(...params);
  res.json({ classes });
});

router.post('/', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const { course_id, title, topic, scheduled_at, duration_minutes = 60 } = req.body || {};
  if (!course_id || !title || !topic || !scheduled_at) {
    return res.status(400).json({ error: 'course_id, title, topic, and scheduled_at are required.' });
  }

  const db = getDb();
  const room = `Courseera-${course_id}-${Date.now().toString(36)}`;
  const instructorId = req.user.role === 'instructor' ? req.user.id : (req.body.instructor_id || req.user.id);

  const result = db
    .prepare(`
      INSERT INTO live_classes (course_id, instructor_id, title, topic, scheduled_at, duration_minutes, meeting_room, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'upcoming')
    `)
    .run(Number(course_id), Number(instructorId), title.trim(), topic.trim(), scheduled_at, Number(duration_minutes), room);

  // Notify enrolled students
  const enrolledStudents = db
    .prepare('SELECT student_id FROM enrollments WHERE course_id = ?')
    .all(Number(course_id));
  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'class')
  `);
  for (const s of enrolledStudents) {
    insertNotif.run(s.student_id, 'New Live Class Scheduled', `${title} scheduled for ${new Date(scheduled_at).toLocaleString('en-IN')}`);
  }

  const created = db.prepare('SELECT * FROM live_classes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ liveClass: created });
});

router.patch('/:id', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM live_classes WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Live class not found.' });

  const {
    status = existing.status,
    recording_url = existing.recording_url,
    title = existing.title,
  } = req.body || {};

  db.prepare('UPDATE live_classes SET status = ?, recording_url = ?, title = ? WHERE id = ?')
    .run(status, recording_url, title, id);

  const updated = db.prepare('SELECT * FROM live_classes WHERE id = ?').get(id);
  res.json({ liveClass: updated });
});

// Student joins live class: verify enrollment & record attendance
router.post('/:id/join', requireAuth, (req, res) => {
  const db = getDb();
  const classId = Number(req.params.id);
  const lc = db.prepare('SELECT * FROM live_classes WHERE id = ?').get(classId);
  if (!lc) return res.status(404).json({ error: 'Live class not found.' });

  if (req.user.role === 'student') {
    const enrolled = db
      .prepare('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?')
      .get(req.user.id, lc.course_id);
    if (!enrolled) {
      return res.status(403).json({
        error: 'Please enroll in this course to join its live classes.',
      });
    }
  }

  if (lc.status === 'upcoming') {
    return res.json({
      allowed: false,
      sessionState: 'waiting',
      message: `Waiting room: This live session starts at ${new Date(lc.scheduled_at).toLocaleString('en-IN')}.`,
    });
  }

  if (lc.status === 'completed') {
    return res.json({
      allowed: false,
      sessionState: 'ended',
      message: 'This live session has ended.',
      recording_url: lc.recording_url || '',
    });
  }

  if (req.user.role === 'student') {
    db.prepare(`
      INSERT OR IGNORE INTO live_attendance (live_class_id, student_id)
      VALUES (?, ?)
    `).run(classId, req.user.id);
    awardXp(req.user.id, 25, 'live_class');
  }

  res.json({ allowed: true, sessionState: 'live', meeting_room: lc.meeting_room });
});

router.get('/:id/questions', requireAuth, (req, res) => {
  const db = getDb();
  const questions = db
    .prepare(`
      SELECT lq.*, u.name as author_name, u.role as author_role
      FROM live_questions lq
      JOIN users u ON u.id = lq.user_id
      WHERE lq.live_class_id = ?
      ORDER BY lq.created_at ASC
    `)
    .all(Number(req.params.id));
  res.json({ questions });
});

router.post('/:id/questions', requireAuth, (req, res) => {
  const { question } = req.body || {};
  if (!question || !question.trim()) {
    return res.status(400).json({ error: 'Question cannot be empty.' });
  }

  const db = getDb();
  const result = db
    .prepare('INSERT INTO live_questions (live_class_id, user_id, question) VALUES (?, ?, ?)')
    .run(Number(req.params.id), req.user.id, question.trim());

  const created = db
    .prepare(`
      SELECT lq.*, u.name as author_name, u.role as author_role
      FROM live_questions lq
      JOIN users u ON u.id = lq.user_id
      WHERE lq.id = ?
    `)
    .get(result.lastInsertRowid);

  res.status(201).json({ question: created });
});

router.patch('/questions/:questionId/answer', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const { answer } = req.body || {};
  if (!answer || !answer.trim()) {
    return res.status(400).json({ error: 'Answer text is required.' });
  }
  const db = getDb();
  db.prepare('UPDATE live_questions SET answer = ?, is_answered = 1 WHERE id = ?')
    .run(answer.trim(), Number(req.params.questionId));
  res.json({ ok: true });
});

export default router;
