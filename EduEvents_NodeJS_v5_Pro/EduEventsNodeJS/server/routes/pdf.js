// server/routes/pdf.js
// PDF download endpoints

const router = require('express').Router();
const db     = require('../config/db');
const { requireAdmin, requireStudent } = require('../middleware/auth');
const pdfGen = require('../utils/pdfGenerator');

// GET /pdf/participants/:eventId  – Admin: download participant list
router.get('/participants/:eventId', requireAdmin, async (req, res) => {
  try {
    const [[event]] = await db.query(
      `SELECT e.*, c.name AS country_name FROM events e
       JOIN countries c ON e.country_code=c.code WHERE e.id=?`, [req.params.eventId]);
    if (!event) return res.status(404).send('Event not found');

    const [regs] = await db.query(
      'SELECT * FROM registrations WHERE event_id=? ORDER BY registered_at', [req.params.eventId]);

    pdfGen.generateParticipantPDF(event, regs, res);
  } catch (err) {
    console.error(err);
    res.status(500).send('PDF generation failed');
  }
});

// GET /pdf/certificate/:bookingId – Student: download certificate
router.get('/certificate/:bookingId', requireStudent, async (req, res) => {
  try {
    const [[reg]] = await db.query(
      `SELECT r.*, e.title AS event_title FROM registrations r
       JOIN events e ON r.event_id=e.id
       WHERE r.booking_id=? AND r.student_id=?`,
      [req.params.bookingId, req.session.student.id]);
    if (!reg) return res.status(404).send('Registration not found');

    const [[win]] = await db.query(
      'SELECT * FROM winners WHERE event_id=? AND student_id=?',
      [reg.event_id, req.session.student.id]);
    if (!win) return res.status(403).send('No certificate available');

    pdfGen.generateCertificate({
      studentName: reg.student_name,
      collegeName: reg.student_college,
      eventTitle:  reg.event_title,
      bookingId:   reg.booking_id,
      rank:        win.rank,
      prize:       win.prize_name
    }, res);
  } catch (err) {
    console.error(err);
    res.status(500).send('Certificate generation failed');
  }
});

module.exports = router;
