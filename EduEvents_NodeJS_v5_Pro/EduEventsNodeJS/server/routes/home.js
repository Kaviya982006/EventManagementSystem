// server/routes/home.js
const router = require('express').Router();
const db = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const [[stats]]     = await db.query('SELECT * FROM vw_dashboard_stats');
    const [featured]    = await db.query(
      `SELECT * FROM vw_event_summary WHERE status='active' ORDER BY start_date ASC LIMIT 6`);
    const [countries]   = await db.query('SELECT * FROM countries ORDER BY name');
    const [announcements] = await db.query(
      `SELECT * FROM announcements ORDER BY is_pinned DESC, published_at DESC LIMIT 5`);

    res.render('home', {
      title: 'EduEvents India – Discover College Events Worldwide',
      stats, featured, countries, announcements
    });
  } catch (err) {
    console.error(err);
    res.render('home', {
      title: 'EduEvents India',
      stats: {}, featured: [], countries: [], announcements: []
    });
  }
});

module.exports = router;
