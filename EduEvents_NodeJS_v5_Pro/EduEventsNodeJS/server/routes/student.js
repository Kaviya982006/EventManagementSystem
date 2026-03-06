// server/routes/student.js
// Student portal: dashboard, my registrations, favorites, preferences, notifications

const router = require('express').Router();
const db     = require('../config/db');
const bcrypt = require('bcrypt');
const { requireStudent } = require('../middleware/auth');

router.use(requireStudent);

// ─────────────────────────────────────────────────────────
//  GET /student/dashboard
// ─────────────────────────────────────────────────────────
router.get('/dashboard', async (req, res) => {
  const sid = req.session.student.id;
  try {
    // My registrations count
    const [[regStats]] = await db.query(
      `SELECT COUNT(*) AS total,
              SUM(total_paid) AS spent,
              SUM(attendance_marked) AS attended
       FROM registrations WHERE student_id=? AND status!='cancelled'`, [sid]);

    // My upcoming registrations
    const [upcoming] = await db.query(
      `SELECT r.*, e.title, e.start_date, e.end_date, e.event_level,
              e.category, e.venue, e.city, e.banner_image
       FROM registrations r JOIN events e ON r.event_id=e.id
       WHERE r.student_id=? AND r.status='confirmed' AND e.start_date >= CURDATE()
       ORDER BY e.start_date ASC LIMIT 4`, [sid]);

    // My favorites
    const [favorites] = await db.query(
      `SELECT e.*, c.flag FROM favorites f
       JOIN events e ON f.event_id=e.id
       JOIN countries c ON e.country_code=c.code
       WHERE f.student_id=? AND e.status='active' ORDER BY f.created_at DESC LIMIT 4`, [sid]);

    // Unread notifications
    const [notifications] = await db.query(
      `SELECT * FROM notifications WHERE (student_id=? OR student_id IS NULL)
         AND is_read=0 ORDER BY created_at DESC LIMIT 8`, [sid]);

    // Recommended events based on preferences
    const student = req.session.student;
    let recSQL = `SELECT e.*, c.flag FROM events e
                  JOIN countries c ON e.country_code=c.code
                  WHERE e.status='active' AND e.start_date >= CURDATE()`;
    const params = [];

    if (student.pref_categories?.length) {
      recSQL += ` AND e.category IN (${student.pref_categories.map(()=>'?').join(',')})`;
      params.push(...student.pref_categories);
    }
    if (student.pref_fee_type === 'free') { recSQL += ' AND e.reg_fee=0'; }
    if (student.pref_fee_type === 'paid') { recSQL += ' AND e.reg_fee>0'; }
    recSQL += ' ORDER BY e.start_date ASC LIMIT 4';

    const [recommended] = await db.query(recSQL, params);

    // Winners I achieved
    const [myWins] = await db.query(
      `SELECT w.*, e.title AS event_title FROM winners w
       JOIN events e ON w.event_id=e.id
       WHERE w.student_id=? ORDER BY w.announced_at DESC`, [sid]);

    res.render('student/dashboard', {
      title: 'My Dashboard', regStats, upcoming, favorites,
      notifications, recommended, myWins
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Error loading dashboard.');
    res.redirect('/');
  }
});

// ─────────────────────────────────────────────────────────
//  GET /student/registrations
// ─────────────────────────────────────────────────────────
router.get('/registrations', async (req, res) => {
  const [regs] = await db.query(
    `SELECT r.*, e.title, e.start_date, e.end_date, e.category,
            e.event_level, e.venue, e.city, e.banner_image, c.flag
     FROM registrations r
     JOIN events e ON r.event_id = e.id
     JOIN countries c ON e.country_code=c.code
     WHERE r.student_id=? ORDER BY r.registered_at DESC`,
    [req.session.student.id]);
  res.render('student/registrations', { title: 'My Registrations', regs });
});

// Cancel registration
router.post('/registrations/:id/cancel', async (req, res) => {
  await db.query(
    'UPDATE registrations SET status="cancelled" WHERE id=? AND student_id=?',
    [req.params.id, req.session.student.id]);
  req.flash('success', 'Registration cancelled.');
  res.redirect('/student/registrations');
});

// ─────────────────────────────────────────────────────────
//  GET /student/favorites
// ─────────────────────────────────────────────────────────
router.get('/favorites', async (req, res) => {
  const sid = req.session.student.id;
  const [favorites] = await db.query(
    `SELECT e.*, c.flag, (e.max_capacity-e.registered_count) AS spots_left,
            COALESCE(e.registration_required,'yes') AS registration_required,
            e.poster_image
     FROM favorites f
     JOIN events e ON f.event_id=e.id
     JOIN countries c ON e.country_code=c.code
     WHERE f.student_id=? ORDER BY f.created_at DESC`, [sid]);

  const [following] = await db.query(
    `SELECT u.*, cf.created_at AS followed_since,
            COUNT(DISTINCT e.id) AS event_count,
            co.name AS country_name
     FROM college_follows cf
     JOIN universities u ON cf.university_id = u.id
     LEFT JOIN countries co ON u.country_code = co.code
     LEFT JOIN events e ON e.organizer_university = u.id AND e.status='active'
     WHERE cf.student_id = ?
     GROUP BY u.id ORDER BY cf.created_at DESC`, [sid]);

  for (const uni of following) {
    const [evs] = await db.query(
      `SELECT e.*, c.flag, COALESCE(e.registration_required,'yes') AS registration_required
       FROM events e JOIN countries c ON e.country_code=c.code
       WHERE e.organizer_university=? AND e.status='active'
       ORDER BY e.created_at DESC LIMIT 3`, [uni.id]);
    uni.events = evs;
  }

  res.render('student/favorites', { title: 'Favorites & Following', favorites, following });
});

// ─────────────────────────────────────────────────────────
//  GET/POST /student/preferences
// ─────────────────────────────────────────────────────────
router.get('/preferences', async (req, res) => {
  const [univs] = await db.query('SELECT * FROM universities ORDER BY country_code, name');
  const [countries] = await db.query('SELECT * FROM countries ORDER BY name');
  res.render('student/preferences', {
    title: 'My Preferences',
    levels:     ['Intracollegiate','Intercollegiate','State','National','International'],
    categories: ['Technical','Cultural','Sports','Academic','Science','Law','Management'],
    univs, countries
  });
});

router.post('/preferences', async (req, res) => {
  const {
    pref_levels, pref_categories, pref_fee_type,
    pref_nearby, pref_radius_km, notif_email, notif_browser
  } = req.body;

  const levelsArr = Array.isArray(pref_levels)     ? pref_levels     : (pref_levels ? [pref_levels] : []);
  const catsArr   = Array.isArray(pref_categories) ? pref_categories : (pref_categories ? [pref_categories] : []);

  await db.query(
    `UPDATE students SET
       pref_levels=?,pref_categories=?,pref_fee_type=?,
       pref_nearby=?,pref_radius_km=?,notif_email=?,notif_browser=?
     WHERE id=?`,
    [JSON.stringify(levelsArr), JSON.stringify(catsArr),
     pref_fee_type||'all', pref_nearby?1:0, pref_radius_km||100,
     notif_email?1:0, notif_browser?1:0,
     req.session.student.id]);

  // Update session
  req.session.student.pref_levels     = levelsArr;
  req.session.student.pref_categories = catsArr;
  req.session.student.pref_fee_type   = pref_fee_type;

  req.flash('success', '✅ Preferences saved! You'll now receive tailored notifications.');
  res.redirect('/student/preferences');
});

// ─────────────────────────────────────────────────────────
//  GET /student/notifications
// ─────────────────────────────────────────────────────────
router.get('/notifications', async (req, res) => {
  const sid = req.session.student.id;
  const [notifications] = await db.query(
    `SELECT * FROM notifications WHERE student_id=? OR student_id IS NULL
     ORDER BY created_at DESC`, [sid]);
  // Mark all as read
  await db.query('UPDATE notifications SET is_read=1 WHERE student_id=? OR student_id IS NULL',[sid]);
  res.render('student/notifications', { title: 'Notifications', notifications });
});

// ─────────────────────────────────────────────────────────
//  GET /student/profile
// ─────────────────────────────────────────────────────────
router.get('/profile', async (req, res) => {
  const [[student]] = await db.query(
    `SELECT s.*, u.name AS uni_name, c.name AS country_name, c.flag
     FROM students s
     LEFT JOIN universities u ON s.university_id=u.id
     LEFT JOIN countries c ON s.country_code=c.code
     WHERE s.id=?`, [req.session.student.id]);
  const [univs]    = await db.query('SELECT * FROM universities ORDER BY name');
  const [countries]= await db.query('SELECT * FROM countries ORDER BY name');
  res.render('student/profile', { title: 'My Profile', student, univs, countries });
});

router.post('/profile', async (req, res) => {
  const { name, phone, branch, year_of_study, university_id, bio } = req.body;
  await db.query(
    'UPDATE students SET name=?,phone=?,branch=?,year_of_study=?,university_id=?,bio=? WHERE id=?',
    [name,phone,branch,year_of_study||null,university_id||null,bio,req.session.student.id]);
  req.session.student.name = name;
  req.flash('success', '✅ Profile updated!');
  res.redirect('/student/profile');
});

// Change password
router.post('/profile/password', async (req, res) => {
  const { current, newpass } = req.body;
  const [[st]] = await db.query('SELECT password FROM students WHERE id=?',[req.session.student.id]);
  if (!(await bcrypt.compare(current, st.password))) {
    req.flash('error', '❌ Current password is incorrect.');
    return res.redirect('/student/profile');
  }
  const hashed = await bcrypt.hash(newpass, 10);
  await db.query('UPDATE students SET password=? WHERE id=?',[hashed,req.session.student.id]);
  req.flash('success', '✅ Password changed!');
  res.redirect('/student/profile');
});

module.exports = router;

// ─────────────────────────────────────────────────────────
//  POST /student/follow/:universityId   – Toggle follow college
// ─────────────────────────────────────────────────────────
router.post('/follow/:universityId', async (req, res) => {
  const sid = req.session.student.id;
  const uid = parseInt(req.params.universityId);
  if (!uid) return res.json({ error: 'Invalid university' });
  try {
    const [[row]] = await db.query(
      'SELECT id FROM college_follows WHERE student_id=? AND university_id=?', [sid, uid]);
    if (row) {
      await db.query('DELETE FROM college_follows WHERE student_id=? AND university_id=?', [sid, uid]);
      return res.json({ followed: false, message: 'Unfollowed' });
    } else {
      await db.query('INSERT INTO college_follows (student_id, university_id) VALUES (?,?)', [sid, uid]);
      return res.json({ followed: true, message: 'Following!' });
    }
  } catch (err) {
    console.error(err);
    res.json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────────────────
//  GET /student/following  – Colleges I follow + their latest events
// ─────────────────────────────────────────────────────────
router.get('/following', async (req, res) => {
  const sid = req.session.student.id;
  try {
    const [following] = await db.query(
      `SELECT u.*, cf.created_at AS followed_since,
              COUNT(DISTINCT e.id) AS event_count
       FROM college_follows cf
       JOIN universities u ON cf.university_id = u.id
       LEFT JOIN events e ON e.organizer_university = u.id AND e.status='active'
       WHERE cf.student_id = ?
       GROUP BY u.id
       ORDER BY cf.created_at DESC`, [sid]);

    // Get latest active events for each followed uni
    for (const uni of following) {
      const [evs] = await db.query(
        `SELECT e.*, c.flag FROM events e
         JOIN countries c ON e.country_code=c.code
         WHERE e.organizer_university=? AND e.status='active'
         ORDER BY e.created_at DESC LIMIT 3`, [uni.id]);
      uni.events = evs;
    }

    const [favorites] = await db.query(
      `SELECT e.*, c.flag FROM favorites f
       JOIN events e ON f.event_id=e.id
       JOIN countries c ON e.country_code=c.code
       WHERE f.student_id=? ORDER BY f.created_at DESC`, [sid]);

    res.render('student/favorites', {
      title: 'Favorites & Following',
      favorites, following
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Error loading following list');
    res.redirect('/student/dashboard');
  }
});
