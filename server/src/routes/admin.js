import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Public contact form submission
router.post('/contact', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'All contact fields are required.' });
  }
  const db = getDb();
  db.prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)')
    .run(name.trim(), email.trim(), subject.trim(), message.trim());
  res.status(201).json({ ok: true, message: 'Thank you! Our team will respond within 24 hours.' });
});

// Admin overview stats & management
router.get('/overview', requireAuth, requireRole('admin'), (_req, res) => {
  const db = getDb();

  const stats = {
    totalStudents: db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get().c,
    totalInstructors: db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'instructor'").get().c,
    totalCourses: db.prepare('SELECT COUNT(*) as c FROM courses').get().c,
    totalEnrollments: db.prepare('SELECT COUNT(*) as c FROM enrollments').get().c,
    totalRevenueInr: db.prepare("SELECT COALESCE(SUM(amount_inr), 0) as s FROM payments WHERE status = 'paid'").get().s,
    totalCertificates: db.prepare('SELECT COUNT(*) as c FROM certificates WHERE revoked = 0').get().c,
  };

  const instructors = db
    .prepare("SELECT id, name, email, phone, bio, expertise, created_at FROM users WHERE role = 'instructor' ORDER BY id DESC")
    .all();

  const students = db
    .prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.created_at,
             COUNT(DISTINCT e.course_id) as enrolled_courses,
             COALESCE(ROUND(AVG(ts.percentage)), 0) as avg_test_score,
             COUNT(DISTINCT cert.id) as certificates_count
      FROM users u
      LEFT JOIN enrollments e ON e.student_id = u.id
      LEFT JOIN test_submissions ts ON ts.student_id = u.id
      LEFT JOIN certificates cert ON cert.student_id = u.id
      WHERE u.role = 'student'
      GROUP BY u.id
      ORDER BY u.id DESC
    `)
    .all();

  const payments = db
    .prepare(`
      SELECT p.*, u.name as student_name, u.email as student_email, c.title as course_title
      FROM payments p
      JOIN users u ON u.id = p.student_id
      JOIN courses c ON c.id = p.course_id
      ORDER BY p.created_at DESC
    `)
    .all();

  const certificates = db
    .prepare(`
      SELECT cert.*, u.name as student_name, c.title as course_title
      FROM certificates cert
      JOIN users u ON u.id = cert.student_id
      JOIN courses c ON c.id = cert.course_id
      ORDER BY cert.issued_at DESC
    `)
    .all();

  const contacts = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 20').all();

  res.json({ stats, instructors, students, payments, certificates, contacts });
});

router.post('/instructors', requireAuth, requireRole('admin'), (req, res) => {
  const { name, email, password, phone = '', bio = '', expertise = '' } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (exists) return res.status(409).json({ error: 'Email already registered.' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(`
      INSERT INTO users (name, email, password_hash, role, phone, bio, expertise, avatar_color)
      VALUES (?, ?, ?, 'instructor', ?, ?, ?, '#0ea5e9')
    `)
    .run(name.trim(), normalizedEmail, hash, phone.trim(), bio.trim(), expertise.trim());

  const instructor = db
    .prepare('SELECT id, name, email, role, phone, bio, expertise, created_at FROM users WHERE id = ?')
    .get(result.lastInsertRowid);

  res.status(201).json({ instructor });
});

// Instructor dashboard overview
router.get('/instructor/overview', requireAuth, requireRole('instructor', 'admin'), (req, res) => {
  const db = getDb();
  const coursesSql =
    req.user.role === 'admin'
      ? 'SELECT * FROM courses ORDER BY id ASC'
      : 'SELECT * FROM courses WHERE instructor_id = ? ORDER BY id ASC';
  const courses = (req.user.role === 'admin'
    ? db.prepare(coursesSql).all()
    : db.prepare(coursesSql).all(req.user.id)
  ).map((c) => ({
    ...c,
    recorded_lessons: JSON.parse(c.recorded_lessons_json || '[]'),
  }));

  const studentPerformance = db
    .prepare(`
      SELECT u.id as student_id, u.name as student_name, u.email as student_email,
             c.id as course_id, c.title as course_title, e.progress_percent, e.status as enrollment_status,
             COALESCE(ROUND(AVG(ts.percentage)), 0) as avg_test_score
      FROM enrollments e
      JOIN users u ON u.id = e.student_id
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN test_submissions ts ON ts.student_id = u.id
      GROUP BY e.id
      ORDER BY e.enrolled_at DESC
    `)
    .all();

  res.json({ courses, studentPerformance });
});

export default router;
