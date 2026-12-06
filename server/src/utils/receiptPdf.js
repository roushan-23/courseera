import PDFDocument from 'pdfkit';

/**
 * Streams a styled A4 PDF Payment Receipt / Tax Invoice to an Express response.
 */
export function streamReceiptPdf(res, payment) {
  const doc = new PDFDocument({ size: 'A4', margin: 45 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Courseera-Receipt-${payment.razorpay_order_id}.pdf"`
  );

  doc.pipe(res);

  const width = doc.page.width;
  const amountInr = Number(payment.amount_inr || 0);
  const baseAmount = Math.round(amountInr / 1.18);
  const gstAmount = amountInr - baseAmount;
  const paidDate = new Date(payment.paid_at || payment.created_at || Date.now()).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  });

  // Top Header Banner
  doc.rect(0, 0, width, 110).fill('#0f172a');
  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text('COURSEERA', 45, 34);
  doc
    .fillColor('#94a3b8')
    .font('Helvetica')
    .fontSize(10)
    .text('Online Programming Learning Platform • Bengaluru, India', 45, 62);

  // PAID Badge
  doc
    .roundedRect(width - 145, 36, 100, 32, 6)
    .fill('#10b981');
  doc
    .fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('PAID', width - 145, 46, { width: 100, align: 'center' });

  // Title
  doc
    .fillColor('#0f172a')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text('OFFICIAL PAYMENT RECEIPT', 45, 136);

  doc
    .moveTo(45, 164)
    .lineTo(width - 45, 164)
    .lineWidth(1)
    .strokeColor('#e2e8f0')
    .stroke();

  // Two-column Metadata: Billed To & Transaction Info
  const metaY = 182;
  doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(9).text('BILLED TO', 45, metaY);
  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(12).text(payment.student_name || 'Student', 45, metaY + 16);
  doc.fillColor('#475569').font('Helvetica').fontSize(10).text(payment.student_email || '', 45, metaY + 34);
  if (payment.student_phone) {
    doc.text(payment.student_phone, 45, metaY + 50);
  }

  const rightX = 315;
  doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(9).text('TRANSACTION DETAILS', rightX, metaY);
  doc.fillColor('#334155').font('Helvetica').fontSize(10);
  doc.text(`Receipt No: RCPT-${payment.id}`, rightX, metaY + 16);
  doc.text(`Payment ID: ${payment.razorpay_payment_id || 'N/A'}`, rightX, metaY + 32);
  doc.text(`Order ID: ${payment.razorpay_order_id}`, rightX, metaY + 48);
  doc.text(`Date (IST): ${paidDate}`, rightX, metaY + 64);
  doc.text(`Method: ${payment.payment_method || 'UPI'}`, rightX, metaY + 80);

  // Itemized Table
  const tableTop = 300;
  doc.rect(45, tableTop, width - 90, 28).fill('#eef2ff');
  doc.fillColor('#3730a3').font('Helvetica-Bold').fontSize(10);
  doc.text('DESCRIPTION', 58, tableTop + 9);
  doc.text('AMOUNT (INR)', width - 165, tableTop + 9, { width: 108, align: 'right' });

  const row1Y = tableTop + 42;
  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(11).text(payment.course_title, 58, row1Y);
  doc
    .fillColor('#64748b')
    .font('Helvetica')
    .fontSize(9)
    .text(`Course Access, Live Classes, Tests & Certificate (${payment.course_duration || 'Self-paced + Live'})`, 58, row1Y + 16);
  doc
    .fillColor('#0f172a')
    .font('Helvetica')
    .fontSize(10)
    .text(`Rs. ${baseAmount.toLocaleString('en-IN')}`, width - 165, row1Y + 4, { width: 108, align: 'right' });

  const row2Y = row1Y + 44;
  doc.fillColor('#475569').font('Helvetica').fontSize(10).text('GST (18% Included)', 58, row2Y);
  doc.text(`Rs. ${gstAmount.toLocaleString('en-IN')}`, width - 165, row2Y, { width: 108, align: 'right' });

  doc
    .moveTo(45, row2Y + 26)
    .lineTo(width - 45, row2Y + 26)
    .lineWidth(1.5)
    .strokeColor('#cbd5e1')
    .stroke();

  const totalY = row2Y + 40;
  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(13).text('TOTAL PAID (INR)', 58, totalY);
  doc
    .fillColor('#4f46e5')
    .font('Helvetica-Bold')
    .fontSize(15)
    .text(`Rs. ${amountInr.toLocaleString('en-IN')}`, width - 175, totalY - 2, { width: 118, align: 'right' });

  // Confirmation Box
  const boxY = totalY + 55;
  doc.roundedRect(45, boxY, width - 90, 56, 8).fillAndStroke('#ecfdf5', '#a7f3d0');
  doc
    .fillColor('#065f46')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('Payment Verified & Course Unlocked', 60, boxY + 14);
  doc
    .fillColor('#047857')
    .font('Helvetica')
    .fontSize(9)
    .text(
      'This is an official computer-generated receipt from Courseera. No physical signature is required.',
      60,
      boxY + 32
    );

  doc.end();
}
