// server/routes/events.js
// Public event browsing + student registration

const router  = require('express').Router();
const db      = require('../config/db');
const { requireStudent } = require('../middleware/auth');
const mailer  = require('../utils/mailer');
const { v4: uuidv4 } = require('uuid');

// Helper: generate booking ID
const genBooking = () => 'EVI' + Math.random().toString(36).substring(2, 10).toUpperCase();

// ─────────────────────────────────────────────────────────
//  GET /events  – Browse all events with filters
// ─────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { q, level, category, country, state, fee, sort, page } = req.query;
    let where = ['e.status = "active"'];
    const params = [];

    if (q)        { where.push('(e.title LIKE ? OR e.organizer_name LIKE ? OR e.description LIKE ?)'); params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
    if (level)    { where.push('e.event_level=?'); params.push(level); }
    if (category) { where.push('e.category=?'); params.push(category); }
    if (country)  { where.push('e.country_code=?'); params.push(country); }
    if (state)    { where.push('e.state_id=?'); params.push(state); }
    if (fee === 'free')  { where.push('e.reg_fee=0'); }
    if (fee === 'paid')  { where.push('e.reg_fee>0'); }
    // PRIMARY CATEGORY: registration type
    const reg = req.query.reg;
    if (reg === 'no')  { where.push("e.registration_required='no'"); }
    if (reg === 'yes') { where.push("e.registration_required='yes'"); }

    const orderMap = {
      date:    'e.start_date ASC',
      fee_asc: 'e.reg_fee ASC',
      fee_desc:'e.reg_fee DESC',
      popular: 'e.registered_count DESC',
      prize:   'e.prize_pool DESC'
    };
    const order = orderMap[sort] || 'e.start_date ASC';

    const limit = 12, offset = (parseInt(page) || 0) * limit;
    const sql = `
      SELECT e.*, c.name AS country_name, c.flag, u.name AS uni_name,
             (e.max_capacity - e.registered_count) AS spots_left,
             ROUND((e.registered_count/e.max_capacity)*100,1) AS fill_pct,
             COALESCE(e.registration_required,'yes') AS registration_required,
             e.poster_image, e.highlights, e.is_featured
      FROM events e
      JOIN countries c ON e.country_code = c.code
      LEFT JOIN universities u ON e.organizer_university = u.id
      WHERE ${where.join(' AND ')}
      ORDER BY ${order}
      LIMIT ${limit} OFFSET ${offset}`;

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM events e WHERE ${where.join(' AND ')}`, params);
    const [events] = await db.query(sql, params);

    // Get filter options
    const [countries]   = await db.query('SELECT * FROM countries ORDER BY name');
    const [states]      = await db.query('SELECT * FROM states ORDER BY name');

    // Student's favorites & following
    let favIds = [], followingIds = [];
    if (req.session.student) {
      const [favs] = await db.query(
        'SELECT event_id FROM favorites WHERE student_id=?', [req.session.student.id]);
      favIds = favs.map(f => f.event_id);
      const [follows] = await db.query(
        'SELECT university_id FROM college_follows WHERE student_id=?', [req.session.student.id]);
      followingIds = follows.map(f => f.university_id);
    }
    // Tag each event with is_favorite
    events.forEach(e => { e.is_favorite = favIds.includes(e.id); });

    // Helper to build URL preserving current filters
    const buildUrl = (overrides) => {
      const p = Object.assign({}, req.query, overrides);
      const qs = Object.entries(p).filter(([,v])=>v).map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('&');
      return '/events' + (qs ? '?'+qs : '');
    };

    const currentPage = parseInt(req.query.page)||1;
    const totalPages  = Math.ceil(total/limit);

    res.render('events/index', {
      title: 'Browse Events', events, total, totalPages, currentPage, limit, offset,
      filters: req.query, countries, states, favIds, followingIds,
      buildUrl,
      levels:     ['Intracollegiate','Intercollegiate','State','National','International'],
      categories: ['Technical','Cultural','Sports','Academic','Science','Law','Management']
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Error loading events.');
    res.redirect('/');
  }
});

// ─────────────────────────────────────────────────────────
//  GET /events/:id  – Event detail
// ─────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [[event]] = await db.query(`
      SELECT e.*, c.name AS country_name, c.flag, c.currency,
             u.name AS uni_name, s.name AS state_name,
             (e.max_capacity - e.registered_count) AS spots_left,
             ROUND((e.registered_count/e.max_capacity)*100,1) AS fill_pct
      FROM events e
      JOIN countries c ON e.country_code = c.code
      LEFT JOIN universities u ON e.organizer_university = u.id
      LEFT JOIN states s ON e.state_id = s.id
      WHERE e.id=?`, [req.params.id]);

    if (!event) { req.flash('error', 'Event not found.'); return res.redirect('/events'); }

    // Parse JSON fields
    event.prize_structure = event.prize_structure ? JSON.parse(event.prize_structure) : {};
    event.winners         = event.winners         ? JSON.parse(event.winners) : null;

    // Winners detail
    const [winners] = await db.query(`
      SELECT w.*, s.name AS student_name, s.email, u.name AS college
      FROM winners w
      JOIN students s ON w.student_id = s.id
      LEFT JOIN universities u ON s.university_id = u.id
      WHERE w.event_id=? ORDER BY w.rank`, [req.params.id]);

    // Is student registered?
    let myRegistration = null, isFavorite = false, isFollowing = false;
    if (req.session.student) {
      const [[reg]] = await db.query(
        'SELECT * FROM registrations WHERE event_id=? AND student_id=? AND status != "cancelled"',
        [req.params.id, req.session.student.id]);
      myRegistration = reg;
      const [[fav]] = await db.query(
        'SELECT id FROM favorites WHERE student_id=? AND event_id=?',
        [req.session.student.id, req.params.id]);
      isFavorite = !!fav;
      if (event.organizer_university) {
        const [[follow]] = await db.query(
          'SELECT id FROM college_follows WHERE student_id=? AND university_id=?',
          [req.session.student.id, event.organizer_university]);
        isFollowing = !!follow;
      }
    }

    // Related events
    const [related] = await db.query(
      `SELECT * FROM events WHERE (category=? OR event_level=?) AND id!=? AND status='active' LIMIT 3`,
      [event.category, event.event_level, event.id]);

    res.render('events/detail', {
      title: event.title, event, winners, myRegistration, isFavorite, isFollowing, related
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Error loading event.');
    res.redirect('/events');
  }
});

// ─────────────────────────────────────────────────────────
//  POST /events/:id/register  – Student registers
// ─────────────────────────────────────────────────────────
router.post('/:id/register', requireStudent, async (req, res) => {
  const { category, payment_method } = req.body;
  const eventId    = parseInt(req.params.id);
  const studentId  = req.session.student.id;

  try {
    const [[event]] = await db.query('SELECT * FROM events WHERE id=? AND status="active"', [eventId]);
    if (!event) { req.flash('error', 'Event not found.'); return res.redirect('/events'); }
    if (event.registered_count >= event.max_capacity) {
      req.flash('error', 'Event is fully booked.'); return res.redirect(`/events/${eventId}`);
    }
    if (event.reg_deadline && new Date(event.reg_deadline) < new Date()) {
      req.flash('error', 'Registration deadline has passed.'); return res.redirect(`/events/${eventId}`);
    }

    // Duplicate check
    const [[existing]] = await db.query(
      'SELECT id FROM registrations WHERE event_id=? AND student_id=? AND status!="cancelled"',
      [eventId, studentId]);
    if (existing) { req.flash('error', 'You are already registered!'); return res.redirect(`/events/${eventId}`); }

    const student = req.session.student;

    // Fee calculation
    const discountMap = { General:0, 'SC-ST/OBC':50, Student:10, Faculty:20, International:0 };
    const discPct     = discountMap[category] || 0;
    const base        = parseFloat(event.reg_fee);
    const discount    = base * discPct / 100;
    const afterDisc   = base - discount;
    const platform    = afterDisc * 0.02;
    const total       = afterDisc + platform;
    const bookingId   = genBooking();

    // If payment required and fee > 0, redirect to payment page first
    if (event.payment_required && total > 0) {
      req.session.pendingRegistration = {
        bookingId, eventId, studentId, category,
        baseFee: base, discPct, discount, platform, total,
        payment_method: payment_method || 'UPI'
      };
      return res.redirect(`/payment/checkout/${eventId}`);
    }

    // Free registration – insert directly
    await db.query(
      `INSERT INTO registrations
       (booking_id,event_id,student_id,student_name,student_email,student_phone,
        student_college,student_roll,student_branch,student_year,student_country,
        category,base_fee,discount_pct,discount_amount,platform_fee,total_paid,
        payment_status,payment_method,status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [bookingId, eventId, studentId,
       student.name, student.email, student.phone,
       student.uni_name || '', student.roll_no, student.branch, student.year_of_study,
       student.country_code || 'IN',
       category, base, discPct, discount, platform, total,
       'paid', 'Free', 'confirmed']);

    // Email confirmation
    mailer.sendRegistrationConfirmation(student.email, {
      studentName: student.name, bookingId,
      eventTitle: event.title,
      eventDate: event.start_date,
      venue: `${event.city}, ${event.venue}`,
      totalPaid: total.toFixed(2)
    }).catch(console.warn);

    // Socket.IO notification
    const io = req.app.get('io');
    io.emit('notification', {
      type: 'registration_confirmed',
      title: '✅ Registration Confirmed!',
      message: `Booking ID: ${bookingId}`
    });

    req.flash('success', `Registered! Booking ID: ${bookingId}`);
    res.redirect(`/student/registrations`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed.');
    res.redirect(`/events/${eventId}`);
  }
});

// ─────────────────────────────────────────────────────────
//  POST /events/:id/favorite  – Toggle favorite
// ─────────────────────────────────────────────────────────
router.post('/:id/favorite', requireStudent, async (req, res) => {
  const eventId   = parseInt(req.params.id);
  const studentId = req.session.student.id;
  try {
    const [[fav]] = await db.query(
      'SELECT id FROM favorites WHERE student_id=? AND event_id=?', [studentId, eventId]);
    if (fav) {
      await db.query('DELETE FROM favorites WHERE id=?', [fav.id]);
      res.json({ favorited: false, message: 'Removed from favorites' });
    } else {
      await db.query('INSERT INTO favorites(student_id,event_id) VALUES(?,?)', [studentId, eventId]);
      res.json({ favorited: true, message: 'Added to favorites! ❤️' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Error updating favorites' });
  }
});

module.exports = router;
