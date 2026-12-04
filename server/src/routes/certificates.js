import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { evaluateCourseCompletion, issueCertificateIfEligible } from '../utils/completion.js';
import { streamCertificatePdf } from '../utils/certificatePdf.js';

const router = Router();

// Student: list my certificates + eligibility status for enrolled courses
router.get('/my', requireAuth, (req, res) => {
  const db = getDb();
  const certificates = db
    .prepare(`
      SELECT cert.*, c.title as course_title, c.level as course_level, c.duration as course_duration, u.name as student_name
      FROM certificates cert
      JOIN courses c ON c.id = cert.course_id
      JOIN users u ON u.id = cert.student_id
      WHERE cert.student_id = ?
      ORDER BY cert.issued_at DESC
    `)
    .all(req.user.id);

  const enrollments = db
    .prepare('SELECT course_id FROM enrollments WHERE student_id = ?')
    .all(req.user.id);

  const eligibility = enrollments.map((e) => {
    const evalRes = evaluateCourseCompletion(req.user.id, e.course_id);
    return {
      courseId: e.course_id,
      courseTitle: evalRes.course?.title,
      eligible: evalRes.eligible,
      reason: evalRes.reason,
      checks: evalRes.checks,
    };
  });

  res.json({ certificates, eligibility });
});

// Student: claim certificate if all completion criteria are verified
router.post('/claim', requireAuth, (req, res) => {
  const { courseId } = req.body || {};
  if (!courseId) return res.status(400).json({ error: 'courseId is required.' });

  const result = issueCertificateIfEligible(req.user.id, Number(courseId));
  if (!result.issued) {
    return res.status(400).json({ error: result.reason, checks: result.checks });
  }
  res.status(result.alreadyExists ? 200 : 201).json(result);
});

// Public: verify certificate by unique ID
router.get('/verify/:uid', (req, res) => {
  const db = getDb();
  const uid = req.params.uid.trim().toUpperCase();
  const cert = db
    .prepare(`
      SELECT cert.*, c.title as course_title, c.level as course_level, c.duration as course_duration,
             u.name as student_name, u.email as student_email
      FROM certificates cert
      JOIN courses c ON c.id = cert.course_id
      JOIN users u ON u.id = cert.student_id
      WHERE UPPER(cert.certificate_uid) = ?
    `)
    .get(uid);

  if (!cert || cert.revoked) {
    return res.status(404).json({
      valid: false,
      error: cert?.revoked ? 'This certificate has been revoked.' : 'No certificate found with that ID.',
    });
  }

  res.json({
    valid: true,
    certificate: {
      certificate_uid: cert.certificate_uid,
      student_name: cert.student_name,
      course_title: cert.course_title,
      course_level: cert.course_level,
      course_duration: cert.course_duration,
      instructor_name: cert.instructor_name,
      completion_date: cert.completion_date,
      issued_at: cert.issued_at,
      platform: 'Courseera',
    },
  });
});

// Download PDF certificate
router.get('/:uid/pdf', (req, res) => {
  const db = getDb();
  const uid = req.params.uid.trim().toUpperCase();
  const cert = db
    .prepare(`
      SELECT cert.*, c.title as course_title, c.level as course_level, c.duration as course_duration,
             u.name as student_name
      FROM certificates cert
      JOIN courses c ON c.id = cert.course_id
      JOIN users u ON u.id = cert.student_id
      WHERE UPPER(cert.certificate_uid) = ? AND cert.revoked = 0
    `)
    .get(uid);

  if (!cert) {
    return res.status(404).json({ error: 'Valid certificate not found.' });
  }

  streamCertificatePdf(res, cert);
});

// Admin: issue certificate (still verifies completion criteria!)
router.post('/admin/issue', requireAuth, requireRole('admin'), (req, res) => {
  const { studentId, courseId } = req.body || {};
  if (!studentId || !courseId) {
    return res.status(400).json({ error: 'studentId and courseId are required.' });
  }
  const result = issueCertificateIfEligible(Number(studentId), Number(courseId));
  if (!result.issued) {
    return res.status(400).json({ error: `Cannot issue certificate: ${result.reason}`, checks: result.checks });
  }
  res.status(201).json(result);
});

export default router;
