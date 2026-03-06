// server/routes/api.js
// JSON API endpoints used by frontend JS

const router = require('express').Router();
const db = require('../config/db');
const { requireAdmin } = require('../middleware/auth');

// GET /api/stats
router.get('/stats', async (req, res) => {
  const [[stats]] = await db.query('SELECT * FROM vw_dashboard_stats');
  res.json(stats);
});

// GET /api/events  (for search autocomplete)
router.get('/events/search', async (req, res) => {
  const q = req.query.q || '';
  const [events] = await db.query(
    `SELECT id, title, category, event_level, city, start_date
     FROM events WHERE title LIKE ? AND status='active' LIMIT 8`,
    [`%${q}%`]);
  res.json(events);
});

// GET /api/universities?country=IN
router.get('/universities', async (req, res) => {
  const { country } = req.query;
  let sql = 'SELECT id, name, city FROM universities';
  const params = [];
  if (country) { sql += ' WHERE country_code=?'; params.push(country); }
  sql += ' ORDER BY name';
  const [univs] = await db.query(sql, params);
  res.json(univs);
});

// GET /api/states?country=IN
router.get('/states', async (req, res) => {
  const { country } = req.query;
  const [states] = await db.query(
    'SELECT * FROM states WHERE country_code=? ORDER BY name', [country||'IN']);
  res.json(states);
});

// GET /api/notifications/unread (for navbar badge)
router.get('/notifications/unread', async (req, res) => {
  if (!req.session.student) return res.json({ count: 0 });
  const [[row]] = await db.query(
    `SELECT COUNT(*) AS count FROM notifications
     WHERE (student_id=? OR student_id IS NULL) AND is_read=0`,
    [req.session.student.id]);
  res.json({ count: row.count });
});

// POST /api/notifications/mark-read (mark all read)
router.post('/notifications/mark-read', async (req, res) => {
  if (!req.session.student) return res.json({ ok: false });
  await db.query(
    'UPDATE notifications SET is_read=1 WHERE student_id=? OR student_id IS NULL',
    [req.session.student.id]);
  res.json({ ok: true });
});

// GET /api/level-chart (for dashboard donut)
router.get('/level-chart', requireAdmin, async (req, res) => {
  const [rows] = await db.query(
    'SELECT event_level AS label, COUNT(*) AS value FROM events GROUP BY event_level');
  res.json(rows);
});



// ── College Follow / Unfollow (POST /api/colleges/:id/follow) ──
router.post('/colleges/:id/follow', async (req, res) => {
  if (!req.session.student) return res.json({ ok: false, error: 'Not logged in' });
  const studentId = req.session.student.id;
  const univId    = parseInt(req.params.id);
  try {
    const [[existing]] = await db.query(
      'SELECT id FROM college_follows WHERE student_id=? AND university_id=?',
      [studentId, univId]);
    if (existing) {
      await db.query('DELETE FROM college_follows WHERE student_id=? AND university_id=?', [studentId, univId]);
      res.json({ ok: true, following: false, message: 'Unfollowed' });
    } else {
      await db.query('INSERT INTO college_follows (student_id,university_id) VALUES(?,?)', [studentId, univId]);
      res.json({ ok: true, following: true, message: 'Following' });
    }
  } catch (err) {
    console.error(err);
    res.json({ ok: false, error: err.message });
  }
});

// ── Get colleges student follows (/api/colleges/following)
router.get('/colleges/following', async (req, res) => {
  if (!req.session.student) return res.json([]);
  const [rows] = await db.query(
    `SELECT u.id, u.name, u.city, c.flag, c.name AS country,
            COUNT(DISTINCT e.id) AS event_count
     FROM college_follows cf
     JOIN universities u ON u.id=cf.university_id
     LEFT JOIN countries c ON c.code=u.country_code
     LEFT JOIN events e ON e.organizer_university=u.id AND e.status='active'
     WHERE cf.student_id=?
     GROUP BY u.id`,
    [req.session.student.id]);
  res.json(rows);
});

// ── Search colleges for follow page
router.get('/colleges/search', async (req, res) => {
  const q = req.query.q || '';
  const studentId = req.session.student?.id;
  const [rows] = await db.query(
    `SELECT u.id, u.name, u.city, c.flag, c.name AS country,
            COUNT(DISTINCT e.id) AS event_count,
            ${studentId ? `(SELECT COUNT(*) FROM college_follows cf WHERE cf.student_id=${db.escape(studentId)} AND cf.university_id=u.id)` : '0'} AS is_following
     FROM universities u
     LEFT JOIN countries c ON c.code=u.country_code
     LEFT JOIN events e ON e.organizer_university=u.id AND e.status='active'
     WHERE u.name LIKE ? OR u.city LIKE ?
     GROUP BY u.id
     ORDER BY event_count DESC, u.name
     LIMIT 20`,
    [`%${q}%`, `%${q}%`]);
  res.json(rows);
});

// ── GET /api/notifications/unread-count
router.get('/notifications/unread-count', async (req, res) => {
  if (!req.session.student) return res.json({ count: 0 });
  const [[row]] = await db.query(
    'SELECT COUNT(*) AS count FROM notifications WHERE (student_id=? OR student_id IS NULL) AND is_read=0',
    [req.session.student.id]);
  res.json({ count: row.count });
});

// ── GET /api/notifications/recent
router.get('/notifications/recent', async (req, res) => {
  if (!req.session.student) return res.json([]);
  const [rows] = await db.query(
    `SELECT * FROM notifications WHERE student_id=? OR student_id IS NULL
     ORDER BY created_at DESC LIMIT 8`, [req.session.student.id]);
  res.json(rows);
});

// ── POST /api/notifications/mark-read
router.post('/notifications/mark-read', async (req, res) => {
  if (!req.session.student) return res.json({ ok: false });
  await db.query('UPDATE notifications SET is_read=1 WHERE student_id=? OR student_id IS NULL', [req.session.student.id]);
  res.redirect('back');
});

module.exports = router;
