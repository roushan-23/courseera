import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// List learning materials (students see only courses they are enrolled in)
router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const { courseId } = req.query;

  let sql = `
    SELECT m.*, c.title as course_title, c.slug as course_slug, c.language_tag,
           u.name as uploader_name
    FROM learning_materials m
    JOIN courses c ON c.id = m.course_id
    LEFT JOIN users u ON u.id = m.uploaded_by
  `;
  const params = [];

  if (req.user.role === 'student') {
    sql += `
      JOIN enrollments e ON e.course_id = m.course_id AND e.student_id = ?
    `;
    params.push(req.user.id);
  }

  if (courseId) {
    sql += ` WHERE m.course_id = ?`;
    params.push(Number(courseId));
  }

  sql += ` ORDER BY m.course_id ASC, m.module_name ASC, m.id ASC`;
  const materials = db.prepare(sql).all(...params);
  res.json({ materials });
});

// Instructor / Admin: upload a learning material to a course module
router.post('/', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const {
    course_id,
    module_name,
    title,
    material_type = 'PDF',
    file_url = '',
    content_preview = '',
  } = req.body || {};

  if (!course_id || !module_name || !title) {
    return res.status(400).json({ error: 'course_id, module_name, and title are required.' });
  }

  const db = getDb();
  const resInsert = db
    .prepare(`
      INSERT INTO learning_materials (course_id, module_name, title, material_type, file_url, content_preview, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      Number(course_id),
      module_name.trim(),
      title.trim(),
      material_type,
      file_url.trim(),
      content_preview.trim(),
      req.user.id
    );

  const created = db.prepare('SELECT * FROM learning_materials WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({ material: created });
});

// Download material (verifies enrollment for students)
router.get('/:id/download', requireAuth, (req, res) => {
  const db = getDb();
  const mat = db
    .prepare(`
      SELECT m.*, c.title as course_title
      FROM learning_materials m
      JOIN courses c ON c.id = m.course_id
      WHERE m.id = ?
    `)
    .get(Number(req.params.id));

  if (!mat) return res.status(404).json({ error: 'Learning material not found.' });

  if (req.user.role === 'student') {
    const enrolled = db
      .prepare('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?')
      .get(req.user.id, mat.course_id);
    if (!enrolled) {
      return res.status(403).json({ error: 'Enroll in this course to download its learning materials.' });
    }
  }

  if (mat.file_url) {
    return res.redirect(mat.file_url);
  }

  const safeName = mat.title.replace(/[^a-zA-Z0-9._-]/g, '_');
  const isPdfType = ['PDF', 'Practice Questions', 'Cheat Sheet', 'Study Guide'].includes(mat.material_type);

  if (isPdfType) {
    const pdfName = safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${pdfName}"`);

    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    doc.pipe(res);
    doc.fillColor('#4f46e5').font('Helvetica-Bold').fontSize(12).text('COURSEERA — STUDY NOTES');
    doc.moveDown(0.3);
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(20).text(mat.course_title);
    doc.fillColor('#475569').font('Helvetica').fontSize(11).text(`${mat.module_name}  •  ${mat.title}`);
    doc.moveDown(1);
    doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1);
    doc.fillColor('#1e293b').font('Helvetica').fontSize(11).text(mat.content_preview || 'Structured study notes and practice exercises.', {
      lineGap: 5,
    });
    doc.end();
    return;
  }

  const body = [
    `Courseera — ${mat.course_title}`,
    `Module: ${mat.module_name}`,
    `Material: ${mat.title} (${mat.material_type})`,
    `====================================================`,
    ``,
    mat.content_preview || 'Study material content.',
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.send(body);
});

export default router;
