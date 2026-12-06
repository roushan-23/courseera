import { Router } from 'express';
import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { streamReceiptPdf } from '../utils/receiptPdf.js';

const router = Router();

const KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || KEY_SECRET;
const IS_PROD = process.env.NODE_ENV === 'production';
const SANDBOX_SECRET = 'local_dev_razorpay_sandbox_secret';

const PROMO_COUPONS = {
  WELCOME20: { type: 'percent', value: 20, maxDiscount: 1000, minAmount: 500, label: '20% Welcome Offer' },
  STUDENT10: { type: 'percent', value: 10, maxDiscount: 600, minAmount: 500, label: '10% Student Discount' },
  FESTIVE500: { type: 'flat', value: 500, maxDiscount: 500, minAmount: 2000, label: 'Flat ₹500 Festive Off' },
  COURSEERA30: { type: 'percent', value: 30, maxDiscount: 1500, minAmount: 1000, label: '30% Launch Special' },
};

function calculateCouponDiscount(rawCode, priceInr) {
  const base = Number(priceInr);
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    return { valid: false, code: '', discountInr: 0, finalAmountInr: base, label: '' };
  }
  const coupon = PROMO_COUPONS[code];
  if (!coupon) {
    return { valid: false, code, error: `Invalid promo code "${code}".` };
  }
  if (base < coupon.minAmount) {
    return {
      valid: false,
      code,
      error: `Promo code "${code}" requires a minimum course price of ₹${coupon.minAmount}.`,
    };
  }
  const rawDiscount =
    coupon.type === 'flat' ? coupon.value : Math.round((base * coupon.value) / 100);
  const discountInr = Math.min(rawDiscount, coupon.maxDiscount, Math.max(0, base - 1));
  return {
    valid: true,
    code,
    label: coupon.label,
    discountInr,
    finalAmountInr: Math.max(1, base - discountInr),
  };
}

function getRazorpayClient() {
  if (KEY_ID && KEY_SECRET) {
    return new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });
  }
  return null;
}

function recordEnrollmentAndNotify(db, payment) {
  const existingEnrollment = db
    .prepare('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(payment.student_id, payment.course_id);

  if (!existingEnrollment) {
    db.prepare(`
      INSERT INTO enrollments (student_id, course_id, payment_id, progress_percent, status)
      VALUES (?, ?, ?, 0, 'active')
    `).run(payment.student_id, payment.course_id, payment.id);
  }

  const course = db.prepare('SELECT title FROM courses WHERE id = ?').get(payment.course_id);
  db.prepare(`
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (?, 'Payment Confirmed!', ?, 'payment')
  `).run(
    payment.student_id,
    `Your payment of ₹${payment.amount_inr} for ${course?.title || 'course'} was verified. Start learning now!`
  );
}

router.post('/validate-coupon', requireAuth, (req, res) => {
  const { courseId, couponCode = '' } = req.body || {};
  if (!courseId || !String(couponCode).trim()) {
    return res.status(400).json({ error: 'courseId and couponCode are required.' });
  }
  const db = getDb();
  const course = db.prepare('SELECT id, price_inr FROM courses WHERE id = ?').get(Number(courseId));
  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }
  const result = calculateCouponDiscount(couponCode, course.price_inr);
  if (!result.valid) {
    return res.status(400).json({ error: result.error });
  }
  res.json({
    valid: true,
    code: result.code,
    label: result.label,
    originalPriceInr: Number(course.price_inr),
    discountInr: result.discountInr,
    finalAmountInr: result.finalAmountInr,
  });
});

router.post('/create-order', requireAuth, async (req, res) => {
  try {
    const { courseId, paymentMethod = 'UPI', couponCode = '' } = req.body || {};
    if (!courseId) {
      return res.status(400).json({ error: 'courseId is required.' });
    }

    const db = getDb();
    const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(Number(courseId));
    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    const existingEnrollment = db
      .prepare('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?')
      .get(req.user.id, course.id);
    if (existingEnrollment) {
      return res.status(409).json({ error: 'You have already purchased this course.' });
    }

    // Always calculate payable amount on the backend from DB price (+ optional validated coupon)
    let amountInr = Number(course.price_inr);
    let appliedCoupon = null;
    if (String(couponCode).trim()) {
      const couponRes = calculateCouponDiscount(couponCode, amountInr);
      if (!couponRes.valid) {
        return res.status(400).json({ error: couponRes.error });
      }
      amountInr = couponRes.finalAmountInr;
      appliedCoupon = { code: couponRes.code, discountInr: couponRes.discountInr, label: couponRes.label };
    }
    const amountPaise = amountInr * 100;
    const client = getRazorpayClient();
    let orderId;
    let mode = 'razorpay_checkout';

    if (client) {
      const order = await client.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: `rcpt_${req.user.id}_${course.id}_${Date.now()}`,
        notes: { courseTitle: course.title, studentEmail: req.user.email },
      });
      orderId = order.id;
    } else {
      if (IS_PROD) {
        return res.status(503).json({
          configurationRequired: true,
          error:
            'Razorpay keys are not configured. RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are required in production.',
        });
      }
      mode = 'sandbox';
      orderId = `order_sandbox_${crypto.randomBytes(6).toString('hex')}`;
    }

    const payRes = db
      .prepare(`
        INSERT INTO payments (student_id, course_id, amount_inr, currency, verified, payment_method, razorpay_order_id, status)
        VALUES (?, ?, ?, 'INR', 0, ?, ?, 'created')
      `)
      .run(req.user.id, course.id, amountInr, paymentMethod, orderId);

    db.prepare(`
      INSERT INTO payment_events (event_id, event_type, razorpay_order_id, payload_json)
      VALUES (?, 'order.created', ?, ?)
    `).run(
      `ord_${orderId}`,
      orderId,
      JSON.stringify({
        studentId: req.user.id,
        courseId: course.id,
        amountInr,
        coupon: appliedCoupon,
      })
    );

    res.status(201).json({
      mode,
      keyId: KEY_ID || 'rzp_test_local_sandbox',
      orderId,
      amount: amountPaise,
      amountInr,
      currency: 'INR',
      paymentRecordId: payRes.lastInsertRowid,
      course: { id: course.id, slug: course.slug, title: course.title },
    });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Could not initialize payment order.' });
  }
});

// Local development sandbox helper ONLY when NODE_ENV !== 'production' and live keys are absent
router.post('/sandbox-authorize', requireAuth, (req, res) => {
  if (IS_PROD || (KEY_ID && KEY_SECRET)) {
    return res.status(403).json({ error: 'Sandbox authorization is disabled when live Razorpay keys or production mode are active.' });
  }
  const { orderId } = req.body || {};
  if (!orderId || !orderId.startsWith('order_sandbox_')) {
    return res.status(400).json({ error: 'Invalid sandbox orderId.' });
  }
  const paymentId = `pay_roushan_${crypto.randomBytes(6).toString('hex')}`;
  const signature = crypto
    .createHmac('sha256', SANDBOX_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  res.json({
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  });
});

router.post('/verify', requireAuth, (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentMethod = 'UPI',
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay payment verification fields.' });
    }

    const db = getDb();
    const payment = db
      .prepare('SELECT * FROM payments WHERE razorpay_order_id = ? AND student_id = ?')
      .get(razorpay_order_id, req.user.id);

    if (!payment) {
      return res.status(404).json({ error: 'Payment order not found.' });
    }

    // Idempotency guard: if already verified & paid, return existing record
    if (payment.status === 'paid' && payment.verified === 1) {
      return res.json({ verified: true, duplicate: true, payment });
    }

    const isSandboxOrder = razorpay_order_id.startsWith('order_sandbox_');
    if (IS_PROD && isSandboxOrder) {
      return res.status(403).json({ error: 'Sandbox orders are not permitted in production.' });
    }

    const secretToUse = KEY_SECRET && !isSandboxOrder ? KEY_SECRET : SANDBOX_SECRET;
    const expectedSignature = crypto
      .createHmac('sha256', secretToUse)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      db.prepare("UPDATE payments SET status = 'failed', verified = 0 WHERE id = ?").run(payment.id);
      db.prepare(`
        INSERT OR IGNORE INTO payment_events (event_id, event_type, razorpay_order_id, razorpay_payment_id, payload_json)
        VALUES (?, 'payment.signature_invalid', ?, ?, '{}')
      `).run(`invsig_${razorpay_order_id}_${Date.now()}`, razorpay_order_id, razorpay_payment_id);
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }

    db.prepare(`
      UPDATE payments
      SET razorpay_payment_id = ?, razorpay_signature = ?, payment_method = ?, status = 'paid', verified = 1, paid_at = ?
      WHERE id = ?
    `).run(razorpay_payment_id, razorpay_signature, paymentMethod, new Date().toISOString(), payment.id);

    recordEnrollmentAndNotify(db, payment);

    db.prepare(`
      INSERT OR IGNORE INTO payment_events (event_id, event_type, razorpay_order_id, razorpay_payment_id, payload_json)
      VALUES (?, 'payment.verified', ?, ?, ?)
    `).run(
      `ver_${razorpay_payment_id}`,
      razorpay_order_id,
      razorpay_payment_id,
      JSON.stringify({ amount_inr: payment.amount_inr, currency: payment.currency })
    );

    const updatedPayment = db.prepare(`
      SELECT p.*, c.title as course_title, c.slug as course_slug, u.name as student_name
      FROM payments p
      JOIN courses c ON c.id = p.course_id
      JOIN users u ON u.id = p.student_id
      WHERE p.id = ?
    `).get(payment.id);

    res.json({ verified: true, payment: updatedPayment });
  } catch (err) {
    console.error('Verify payment error:', err);
    res.status(500).json({ error: 'Payment verification error.' });
  }
});

// Mark failed/cancelled checkout attempt safely (never creates enrollment)
router.post('/mark-failed', requireAuth, (req, res) => {
  const { razorpay_order_id, reason = 'Payment cancelled or failed' } = req.body || {};
  if (!razorpay_order_id) {
    return res.status(400).json({ error: 'razorpay_order_id is required.' });
  }
  const db = getDb();
  const payment = db
    .prepare('SELECT * FROM payments WHERE razorpay_order_id = ? AND student_id = ?')
    .get(razorpay_order_id, req.user.id);

  if (payment && payment.status !== 'paid') {
    db.prepare("UPDATE payments SET status = 'failed', verified = 0 WHERE id = ?").run(payment.id);
    db.prepare(`
      INSERT OR IGNORE INTO payment_events (event_id, event_type, razorpay_order_id, payload_json)
      VALUES (?, 'payment.failed_client', ?, ?)
    `).run(`fail_${razorpay_order_id}_${Date.now()}`, razorpay_order_id, JSON.stringify({ reason }));
  }
  res.json({ ok: true });
});

router.get('/history', requireAuth, (req, res) => {
  const db = getDb();
  const payments = db
    .prepare(`
      SELECT p.*, c.title as course_title, c.slug as course_slug
      FROM payments p
      JOIN courses c ON c.id = p.course_id
      WHERE p.student_id = ?
      ORDER BY p.created_at DESC
    `)
    .all(req.user.id);
  res.json({ payments });
});

// Fetch verified payment summary by orderId (used after Razorpay redirect callback)
router.get('/order/:orderId', requireAuth, (req, res) => {
  const db = getDb();
  const payment = db
    .prepare(`
      SELECT p.*, c.title as course_title, c.slug as course_slug, u.name as student_name
      FROM payments p
      JOIN courses c ON c.id = p.course_id
      JOIN users u ON u.id = p.student_id
      WHERE p.razorpay_order_id = ? AND p.student_id = ?
    `)
    .get(req.params.orderId, req.user.id);
  if (!payment) return res.status(404).json({ error: 'Payment order not found.' });
  res.json({ payment });
});

// Download official PDF Payment Receipt
router.get('/:orderId/receipt', requireAuth, (req, res) => {
  const db = getDb();
  const payment = db
    .prepare(`
      SELECT p.*, c.title as course_title, c.duration as course_duration,
             u.name as student_name, u.email as student_email, u.phone as student_phone
      FROM payments p
      JOIN courses c ON c.id = p.course_id
      JOIN users u ON u.id = p.student_id
      WHERE p.razorpay_order_id = ? AND p.status = 'paid'
    `)
    .get(req.params.orderId);

  if (!payment) {
    return res.status(404).json({ error: 'Paid transaction not found.' });
  }
  if (req.user.role !== 'admin' && payment.student_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  streamReceiptPdf(res, payment);
});

// Official Razorpay Hosted Checkout redirect callback_url handler
router.post('/razorpay-callback', (req, res) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5174';
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !KEY_SECRET) {
    return res.redirect(`${clientUrl}/payment/failed?reason=verification_missing`);
  }

  const expectedSignature = crypto
    .createHmac('sha256', KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const db = getDb();
  const payment = db
    .prepare('SELECT * FROM payments WHERE razorpay_order_id = ?')
    .get(razorpay_order_id);

  if (!payment || expectedSignature !== razorpay_signature) {
    if (payment && payment.status !== 'paid') {
      db.prepare("UPDATE payments SET status = 'failed', verified = 0 WHERE id = ?").run(payment.id);
    }
    return res.redirect(`${clientUrl}/payment/failed?reason=invalid_signature`);
  }

  if (payment.status !== 'paid' || payment.verified !== 1) {
    db.prepare(`
      UPDATE payments
      SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'paid', verified = 1, paid_at = ?
      WHERE id = ?
    `).run(razorpay_payment_id, razorpay_signature, new Date().toISOString(), payment.id);
    recordEnrollmentAndNotify(db, payment);
  }

  return res.redirect(`${clientUrl}/payment/success?order_id=${encodeURIComponent(razorpay_order_id)}`);
});

// Student: request a refund on a paid transaction
router.post('/:id/refund-request', requireAuth, (req, res) => {
  const db = getDb();
  const paymentId = Number(req.params.id);
  const { reason = '' } = req.body || {};
  if (!reason.trim()) {
    return res.status(400).json({ error: 'Please provide a reason for the refund request.' });
  }

  const payment = db
    .prepare('SELECT * FROM payments WHERE id = ? AND student_id = ?')
    .get(paymentId, req.user.id);

  if (!payment) return res.status(404).json({ error: 'Payment record not found.' });
  if (payment.status !== 'paid') {
    return res.status(400).json({ error: 'Only completed payments are eligible for refund review.' });
  }
  if (payment.refund_status !== 'none') {
    return res.status(400).json({ error: `Refund is already ${payment.refund_status}.` });
  }

  db.prepare(`
    UPDATE payments SET refund_status = 'requested', refund_reason = ? WHERE id = ?
  `).run(reason.trim(), paymentId);

  res.json({ ok: true, refund_status: 'requested' });
});

// Admin: approve or reject refund request
router.patch('/admin/:id/refund', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const db = getDb();
    const paymentId = Number(req.params.id);
    const { action } = req.body || {}; // 'approve' | 'reject'

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be approve or reject.' });
    }

    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
    if (!payment) return res.status(404).json({ error: 'Payment not found.' });

    if (action === 'reject') {
      db.prepare("UPDATE payments SET refund_status = 'rejected' WHERE id = ?").run(paymentId);
      db.prepare(`
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (?, 'Refund Request Update', 'Your refund request was reviewed and could not be approved under our refund policy.', 'payment')
      `).run(payment.student_id);
      return res.json({ ok: true, refund_status: 'rejected' });
    }

    let refundId = `rfnd_local_${crypto.randomBytes(5).toString('hex')}`;
    const client = getRazorpayClient();
    if (client && payment.razorpay_payment_id && !payment.razorpay_payment_id.startsWith('pay_sandbox_') && !payment.razorpay_payment_id.startsWith('pay_demo_')) {
      const rzpRefund = await client.payments.refund(payment.razorpay_payment_id, {
        amount: payment.amount_inr * 100,
      });
      refundId = rzpRefund.id;
    }

    db.prepare("UPDATE payments SET refund_status = 'refunded', refund_id = ? WHERE id = ?")
      .run(refundId, paymentId);

    db.prepare(`
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (?, 'Refund Processed', ?, 'payment')
    `).run(payment.student_id, `Your refund of ₹${payment.amount_inr} (${refundId}) has been initiated.`);

    res.json({ ok: true, refund_status: 'refunded', refund_id: refundId });
  } catch (err) {
    console.error('Refund error:', err);
    res.status(500).json({ error: 'Failed to process refund.' });
  }
});

// Razorpay Webhook verification (HMAC-SHA256 + idempotent event logging)
router.post('/webhook', (req, res) => {
  const secretToUse = WEBHOOK_SECRET || (!IS_PROD ? SANDBOX_SECRET : '');
  const signature = req.headers['x-razorpay-signature'];
  if (!secretToUse || !signature) {
    return res.status(400).json({ error: 'Missing webhook signature or secret.' });
  }

  const expected = crypto
    .createHmac('sha256', secretToUse)
    .update(JSON.stringify(req.body))
    .digest('hex');

  if (expected !== signature) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }

  const db = getDb();
  const eventId = req.headers['x-razorpay-event-id'] || req.body?.id || `wh_${crypto.createHash('sha256').update(JSON.stringify(req.body)).digest('hex').slice(0, 16)}`;

  const existingEvent = db.prepare('SELECT id FROM payment_events WHERE event_id = ?').get(eventId);
  if (existingEvent) {
    return res.json({ received: true, duplicate: true });
  }

  const eventType = req.body?.event || 'unknown';
  const entity = req.body?.payload?.payment?.entity || {};
  const orderId = entity.order_id || '';
  const payId = entity.id || '';

  db.prepare(`
    INSERT INTO payment_events (event_id, event_type, razorpay_order_id, razorpay_payment_id, payload_json)
    VALUES (?, ?, ?, ?, ?)
  `).run(eventId, eventType, orderId, payId, JSON.stringify(req.body || {}));

  if (orderId) {
    const payment = db.prepare('SELECT * FROM payments WHERE razorpay_order_id = ?').get(orderId);
    if (payment) {
      if (eventType === 'payment.captured' && payment.status !== 'paid') {
        db.prepare(`
          UPDATE payments SET razorpay_payment_id = ?, status = 'paid', verified = 1, paid_at = datetime('now') WHERE id = ?
        `).run(payId || payment.razorpay_payment_id, payment.id);
        recordEnrollmentAndNotify(db, payment);
      } else if (eventType === 'payment.failed' && payment.status !== 'paid') {
        db.prepare("UPDATE payments SET status = 'failed', verified = 0 WHERE id = ?").run(payment.id);
      }
    }
  }

  res.json({ received: true, duplicate: false });
});

export default router;
