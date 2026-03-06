// server/utils/mailer.js
// Nodemailer-based email service for all transactional emails

const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST  || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const FROM = process.env.EMAIL_FROM || 'EduEvents <no-reply@eduevents.com>';

// ── Base HTML template ────────────────────────────────────
const htmlWrap = (title, body) => `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  body{font-family:'Segoe UI',Arial,sans-serif;background:#f0f4ff;margin:0;padding:0}
  .wrap{max-width:600px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.08)}
  .header{background:linear-gradient(135deg,#1a237e,#0288d1);padding:32px 28px;text-align:center;color:#fff}
  .header h1{margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px}
  .header p{margin:8px 0 0;opacity:.85;font-size:14px}
  .body{padding:32px 28px}
  .btn{display:inline-block;background:linear-gradient(135deg,#1a237e,#0288d1);color:#fff;padding:12px 32px;border-radius:50px;text-decoration:none;font-weight:700;font-size:15px;margin:20px 0}
  .card{background:#f8faff;border-left:4px solid #0288d1;border-radius:8px;padding:16px 20px;margin:16px 0}
  .row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #e8eaf6;font-size:14px}
  .row:last-child{border-bottom:none}
  .label{color:#666;font-weight:600}
  .value{color:#1a237e;font-weight:700}
  .footer{background:#f8f9fa;padding:16px 28px;text-align:center;color:#999;font-size:12px;border-top:1px solid #e0e0e0}
  .badge{display:inline-block;background:#e3f2fd;color:#0288d1;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:700}
  .green{color:#22c55e;font-weight:800}
  .big{font-size:20px;font-weight:800;color:#1a237e}
</style></head><body>
<div class="wrap">
  <div class="header"><h1>🎓 EduEvents India</h1><p>${title}</p></div>
  <div class="body">${body}</div>
  <div class="footer">© 2025 EduEvents India · <a href="#">Unsubscribe</a> · This is an automated email</div>
</div></body></html>`;

// ── 1. Registration Confirmation ──────────────────────────
exports.sendRegistrationConfirmation = async (to, data) => {
  const body = `
    <p>Hi <strong>${data.studentName}</strong>,</p>
    <p>🎉 Your registration is <span class="green">CONFIRMED!</span></p>
    <div class="card">
      <div class="row"><span class="label">Booking ID</span><span class="value">${data.bookingId}</span></div>
      <div class="row"><span class="label">Event</span><span class="value">${data.eventTitle}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${data.eventDate}</span></div>
      <div class="row"><span class="label">Venue</span><span class="value">${data.venue}</span></div>
      <div class="row"><span class="label">Amount Paid</span><span class="value green">₹${data.totalPaid}</span></div>
    </div>
    <p>Please keep your Booking ID handy for event entry.</p>
    <a href="${process.env.APP_URL}/student/registrations" class="btn">View My Registrations</a>
    <p style="color:#666;font-size:13px">Need help? Reply to this email.</p>`;

  return transporter.sendMail({
    from: FROM, to,
    subject: `✅ Registration Confirmed – ${data.eventTitle} | EduEvents`,
    html: htmlWrap('Registration Confirmation', body)
  });
};

// ── 2. Welcome Email ──────────────────────────────────────
exports.sendWelcome = async (to, name) => {
  const body = `
    <p>Hi <strong>${name}</strong>,</p>
    <p>Welcome to <strong>EduEvents India</strong> – India's largest college event platform!</p>
    <p>You can now discover and register for thousands of events across India and the world:</p>
    <ul>
      <li>🏫 Intracollegiate events at your campus</li>
      <li>🏆 Intercollegiate fests</li>
      <li>🗺️ State-level championships</li>
      <li>🇮🇳 National competitions</li>
      <li>🌏 International conferences</li>
    </ul>
    <a href="${process.env.APP_URL}/events" class="btn">Explore Events →</a>`;

  return transporter.sendMail({
    from: FROM, to,
    subject: `🎓 Welcome to EduEvents India, ${name}!`,
    html: htmlWrap('Welcome to EduEvents!', body)
  });
};

// ── 3. Deadline Reminder ──────────────────────────────────
exports.sendDeadlineReminder = async (to, eventTitle, deadline) => {
  const body = `
    <p>⏰ <strong>Registration Deadline Reminder!</strong></p>
    <p>The registration deadline for <strong>${eventTitle}</strong> is approaching.</p>
    <div class="card">
      <div class="row"><span class="label">Event</span><span class="value">${eventTitle}</span></div>
      <div class="row"><span class="label">Deadline</span><span class="value" style="color:#ef4444">${deadline}</span></div>
    </div>
    <a href="${process.env.APP_URL}/events" class="btn">Register Now →</a>`;

  return transporter.sendMail({
    from: FROM, to,
    subject: `⏰ Deadline Reminder: ${eventTitle} – 2 Days Left!`,
    html: htmlWrap('Registration Closing Soon!', body)
  });
};

// ── 4. Winner Announcement ────────────────────────────────
exports.sendWinnerAnnouncement = async (to, data) => {
  const medals = ['🥇','🥈','🥉'];
  const medal = medals[data.rank - 1] || '🏆';
  const body = `
    <p>Hi <strong>${data.studentName}</strong>,</p>
    <p>${medal} Congratulations! You have won <strong>${data.eventTitle}</strong>!</p>
    <div class="card">
      <div class="row"><span class="label">Event</span><span class="value">${data.eventTitle}</span></div>
      <div class="row"><span class="label">Your Rank</span><span class="value big">${medal} #${data.rank}</span></div>
      <div class="row"><span class="label">Prize</span><span class="value green">${data.prize}</span></div>
    </div>
    <p>Your certificate will be emailed within 7 days.</p>
    <a href="${process.env.APP_URL}/student/dashboard" class="btn">View Dashboard →</a>`;

  return transporter.sendMail({
    from: FROM, to,
    subject: `${medal} You Won! – ${data.eventTitle} Winner Announcement`,
    html: htmlWrap('Winner Announcement! 🎉', body)
  });
};

// ── 5. New Event Notification ─────────────────────────────
exports.sendNewEventNotification = async (recipients, event) => {
  const body = `
    <p>A new event matching your preferences has been posted:</p>
    <div class="card">
      <div class="row"><span class="label">Event</span><span class="value">${event.title}</span></div>
      <div class="row"><span class="label">Category</span><span class="value">${event.category}</span></div>
      <div class="row"><span class="label">Level</span><span class="value">${event.event_level}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${event.start_date}</span></div>
      <div class="row"><span class="label">Venue</span><span class="value">${event.city}, ${event.venue}</span></div>
      <div class="row"><span class="label">Fee</span><span class="value">${event.reg_fee == 0 ? 'FREE' : '₹'+event.reg_fee}</span></div>
    </div>
    <a href="${process.env.APP_URL}/events/${event.id}" class="btn">View Event →</a>`;

  for (const email of recipients) {
    await transporter.sendMail({
      from: FROM, to: email,
      subject: `🆕 New Event: ${event.title} | EduEvents`,
      html: htmlWrap('New Event Alert!', body)
    }).catch(console.warn);
  }
};

// ── 6. Payment Receipt ────────────────────────────────────
exports.sendPaymentReceipt = async (to, data) => {
  const body = `
    <p>Hi <strong>${data.studentName}</strong>,</p>
    <p>✅ Payment received successfully!</p>
    <div class="card">
      <div class="row"><span class="label">Transaction ID</span><span class="value">${data.txnId}</span></div>
      <div class="row"><span class="label">Booking ID</span><span class="value">${data.bookingId}</span></div>
      <div class="row"><span class="label">Event</span><span class="value">${data.eventTitle}</span></div>
      <div class="row"><span class="label">Amount</span><span class="value green">₹${data.amount}</span></div>
      <div class="row"><span class="label">Method</span><span class="value">${data.method}</span></div>
      <div class="row"><span class="label">Date</span><span class="value">${new Date().toLocaleDateString('en-IN')}</span></div>
    </div>
    <a href="${process.env.APP_URL}/student/registrations" class="btn">View Booking →</a>`;

  return transporter.sendMail({
    from: FROM, to,
    subject: `💳 Payment Receipt – ${data.eventTitle} | EduEvents`,
    html: htmlWrap('Payment Successful!', body)
  });
};

// ── College Event Notification (sent to students following a university)
exports.sendCollegeEventNotification = async (emails, event) => {
  const fee = parseFloat(event.reg_fee||0) === 0 ? 'FREE' : `₹${parseInt(event.reg_fee).toLocaleString('en-IN')}`;
  const html = `
  <div style="font-family:DM Sans,Arial,sans-serif;max-width:600px;margin:0 auto">
    <div style="background:linear-gradient(135deg,#1a237e,#0288d1);padding:2rem;border-radius:16px 16px 0 0;text-align:center">
      <div style="font-size:2.5rem">🏛</div>
      <h2 style="color:#fff;margin:.5rem 0;font-size:1.4rem">${event.uniName} just posted a new event!</h2>
      <p style="color:rgba(255,255,255,.8);margin:0;font-size:13px">You follow this institution on EduEvents</p>
    </div>
    <div style="background:#fff;padding:2rem;border:1px solid #e5e7eb;border-radius:0 0 16px 16px">
      <h3 style="color:#1a237e;margin:0 0 1rem">${event.title}</h3>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">📊 Level</td><td style="font-weight:700">${event.event_level}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">🏷️ Category</td><td style="font-weight:700">${event.category}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">📅 Date</td><td style="font-weight:700">${event.start_date}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">📍 Location</td><td style="font-weight:700">${event.city}, ${event.venue||''}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;font-size:13px">💰 Fee</td><td style="font-weight:700;color:${fee==='FREE'?'#16a34a':'#1a237e'}">${fee}</td></tr>
      </table>
      <div style="text-align:center;margin-top:1.5rem">
        <a href="${process.env.APP_URL||'http://localhost:3000'}/events/${event.id}"
           style="background:linear-gradient(135deg,#1a237e,#0288d1);color:#fff;padding:12px 32px;border-radius:50px;text-decoration:none;font-weight:700;font-size:15px">
           View &amp; Register →
        </a>
      </div>
      <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:1.5rem">
        You receive this because you follow ${event.uniName}.<br>
        <a href="${process.env.APP_URL||'http://localhost:3000'}/student/favorites#following" style="color:#6b7280">Manage following</a>
      </p>
    </div>
  </div>`;
  for (const email of emails) {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'EduEvents <noreply@eduevents.com>',
      to: email,
      subject: `🏛 ${event.uniName} posted: ${event.title}`,
      html
    }).catch(console.warn);
  }
};
