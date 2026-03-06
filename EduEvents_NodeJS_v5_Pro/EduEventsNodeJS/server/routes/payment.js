// server/routes/payment.js
// Dummy payment integration – simulates Razorpay/UPI flow

const router = require('express').Router();
const db     = require('../config/db');
const mailer = require('../utils/mailer');
const { requireStudent } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// ─────────────────────────────────────────────────────────
//  GET /payment/checkout/:eventId – Show payment page
// ─────────────────────────────────────────────────────────
router.get('/checkout/:eventId', requireStudent, async (req, res) => {
  const pending = req.session.pendingRegistration;
  if (!pending || pending.eventId != req.params.eventId) {
    req.flash('error', 'Please start registration again.');
    return res.redirect(`/events/${req.params.eventId}`);
  }
  const [[event]] = await db.query(
    `SELECT e.*, c.name AS country_name, c.currency
     FROM events e JOIN countries c ON e.country_code=c.code WHERE e.id=?`,
    [req.params.eventId]);
  res.render('payment/checkout', { title: 'Complete Payment', event, pending });
});

// ─────────────────────────────────────────────────────────
//  POST /payment/process – Process dummy payment
// ─────────────────────────────────────────────────────────
router.post('/process', requireStudent, async (req, res) => {
  const { payment_method, upi_id, card_number } = req.body;
  const pending = req.session.pendingRegistration;
  if (!pending) {
    req.flash('error', 'Session expired. Start again.');
    return res.redirect('/events');
  }

  try {
    const student  = req.session.student;
    const [[event]]= await db.query('SELECT * FROM events WHERE id=?', [pending.eventId]);
    const txnId    = 'TXN' + uuidv4().replace(/-/g,'').substring(0,12).toUpperCase();

    // Simulate 95% success rate for demo (always succeed in UI)
    const gatewayResponse = {
      status: 'captured',
      txn_id: txnId,
      method: payment_method,
      amount: pending.total,
      timestamp: new Date().toISOString()
    };

    // Insert registration
    await db.query(
      `INSERT INTO registrations
       (booking_id,event_id,student_id,student_name,student_email,student_phone,
        student_college,student_roll,student_branch,student_year,student_country,
        category,base_fee,discount_pct,discount_amount,platform_fee,total_paid,
        payment_status,payment_method,transaction_id,payment_at,status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),?)`,
      [pending.bookingId, pending.eventId, pending.studentId,
       student.name, student.email, student.phone || '',
       student.uni_name || '', student.roll_no || '', student.branch || '',
       student.year_of_study || null, student.country_code || 'IN',
       pending.category, pending.baseFee, pending.discPct,
       pending.discount, pending.platform, pending.total,
       'paid', payment_method, txnId, 'confirmed']);

    // Log payment
    const [[reg]] = await db.query(
      'SELECT id FROM registrations WHERE booking_id=?', [pending.bookingId]);
    await db.query(
      `INSERT INTO payments(registration_id,booking_id,amount,method,gateway_response,status,gateway_txn_id)
       VALUES(?,?,?,?,?,?,?)`,
      [reg.id, pending.bookingId, pending.total, payment_method,
       JSON.stringify(gatewayResponse), 'success', txnId]);

    // Clear session
    delete req.session.pendingRegistration;

    // Send emails
    mailer.sendRegistrationConfirmation(student.email, {
      studentName: student.name, bookingId: pending.bookingId,
      eventTitle: event.title, eventDate: event.start_date,
      venue: `${event.city}, ${event.venue}`, totalPaid: pending.total.toFixed(2)
    }).catch(console.warn);

    mailer.sendPaymentReceipt(student.email, {
      studentName: student.name, txnId,
      bookingId: pending.bookingId, eventTitle: event.title,
      amount: pending.total.toFixed(2), method: payment_method
    }).catch(console.warn);

    res.render('payment/success', {
      title: 'Payment Successful',
      bookingId: pending.bookingId, txnId,
      amount: pending.total, event
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Payment failed. Please try again.');
    res.redirect(`/payment/checkout/${pending.eventId}`);
  }
});

// ─────────────────────────────────────────────────────────
//  POST /payment/simulate  – Quick UPI simulation (AJAX)
// ─────────────────────────────────────────────────────────
router.post('/simulate', requireStudent, async (req, res) => {
  await new Promise(r => setTimeout(r, 2000)); // simulate delay
  res.json({
    success: true,
    txn_id: 'TXN' + Math.random().toString(36).substring(2, 14).toUpperCase(),
    message: 'Payment authorized!'
  });
});

module.exports = router;
