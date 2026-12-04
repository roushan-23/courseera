import PDFDocument from 'pdfkit';

/**
 * Streams a styled landscape A4 completion certificate PDF to an Express response.
 */
export function streamCertificatePdf(res, certData) {
  const doc = new PDFDocument({
    layout: 'landscape',
    size: 'A4',
    margin: 40,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Certificate-${certData.certificate_uid}.pdf"`
  );

  doc.pipe(res);

  const width = doc.page.width;
  const height = doc.page.height;

  // Soft background
  doc.rect(0, 0, width, height).fill('#f8fafc');

  // Outer navy border
  doc
    .lineWidth(6)
    .strokeColor('#1e1b4b')
    .rect(22, 22, width - 44, height - 44)
    .stroke();

  // Inner gold accent border
  doc
    .lineWidth(1.5)
    .strokeColor('#d97706')
    .rect(34, 34, width - 68, height - 68)
    .stroke();

  // Header brand
  doc
    .fillColor('#4f46e5')
    .font('Helvetica-Bold')
    .fontSize(15)
    .text('COURSEERA', 0, 64, { align: 'center', characterSpacing: 3 });

  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(10)
    .text('ONLINE PROGRAMMING LEARNING PLATFORM', 0, 86, { align: 'center', characterSpacing: 1.5 });

  // Main title
  doc
    .fillColor('#0f172a')
    .font('Helvetica-Bold')
    .fontSize(34)
    .text('CERTIFICATE OF COMPLETION', 0, 125, { align: 'center' });

  // Decorative divider
  doc
    .moveTo(width / 2 - 90, 174)
    .lineTo(width / 2 + 90, 174)
    .lineWidth(2)
    .strokeColor('#d97706')
    .stroke();

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(13)
    .text('This is to proudly certify that', 0, 198, { align: 'center' });

  // Student Name
  doc
    .fillColor('#1e1b4b')
    .font('Helvetica-Bold')
    .fontSize(30)
    .text(certData.student_name, 0, 225, { align: 'center' });

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(13)
    .text('has successfully completed all lessons, weekly assessments, and practical assignments for', 0, 272, {
      align: 'center',
    });

  // Course Name
  doc
    .fillColor('#4f46e5')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text(certData.course_title, 60, 302, { align: 'center', width: width - 120 });

  doc
    .fillColor('#334155')
    .font('Helvetica')
    .fontSize(11)
    .text(
      `Level: ${certData.course_level}   •   Duration: ${certData.course_duration}   •   Completed on: ${certData.completion_date}`,
      0,
      344,
      { align: 'center' }
    );

  // Signatures & Certificate ID row
  const sigY = 435;

  // Left signature: Instructor
  doc
    .moveTo(95, sigY)
    .lineTo(275, sigY)
    .lineWidth(1)
    .strokeColor('#94a3b8')
    .stroke();
  doc
    .fillColor('#0f172a')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(certData.instructor_name, 95, sigY + 8, { width: 180, align: 'center' });
  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(10)
    .text('Course Instructor', 95, sigY + 25, { width: 180, align: 'center' });

  // Center badge: Certificate ID
  doc
    .roundedRect(width / 2 - 110, sigY - 12, 220, 52, 6)
    .fillAndStroke('#eef2ff', '#c7d2fe');
  doc
    .fillColor('#4338ca')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('VERIFIED CERTIFICATE ID', width / 2 - 110, sigY - 3, { width: 220, align: 'center' });
  doc
    .fillColor('#1e1b4b')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(certData.certificate_uid, width / 2 - 110, sigY + 14, { width: 220, align: 'center' });

  // Right signature: Administrator
  doc
    .moveTo(width - 275, sigY)
    .lineTo(width - 95, sigY)
    .lineWidth(1)
    .strokeColor('#94a3b8')
    .stroke();
  doc
    .fillColor('#0f172a')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Vikram Mehta', width - 275, sigY + 8, { width: 180, align: 'center' });
  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(10)
    .text('Director, Courseera', width - 275, sigY + 25, { width: 180, align: 'center' });

  // Footer verification note
  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(9)
    .text(
      `Verify authenticity anytime at Courseera Certificate Verification Portal using ID: ${certData.certificate_uid}`,
      0,
      height - 56,
      { align: 'center' }
    );

  doc.end();
}
