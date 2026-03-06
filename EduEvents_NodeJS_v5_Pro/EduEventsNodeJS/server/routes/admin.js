// server/routes/admin.js
// Full admin panel: dashboard, events CRUD, registrations, winners, analytics

const router  = require('express').Router();
const db      = require('../config/db');
const bcrypt  = require('bcrypt');
const mailer  = require('../utils/mailer');
const { requireAdmin } = require('../middleware/auth');
const path    = require('path');
const sharp   = require('sharp');

// All admin routes require login
router.use(requireAdmin);

// ─────────────────────────────────────────────────────────
//  Dashboard
// ─────────────────────────────────────────────────────────
router.get('/dashboard', async (req, res) => {
  try {
    const [[stats]]  = await db.query('SELECT * FROM vw_dashboard_stats');
    const [events]   = await db.query(`
      SELECT e.*, c.flag, u.name AS uni_name,
             (e.max_capacity-e.registered_count) AS spots_left
      FROM events e
      JOIN countries c ON e.country_code=c.code
      LEFT JOIN universities u ON e.organizer_university=u.id
      ORDER BY e.created_at DESC LIMIT 10`);
    const [recentRegs] = await db.query(`
      SELECT r.*, e.title AS event_title, e.event_level
      FROM registrations r JOIN events e ON r.event_id=e.id
      ORDER BY r.registered_at DESC LIMIT 8`);
    const [levelStats] = await db.query(`
      SELECT event_level, COUNT(*) AS count,
             SUM(registered_count) AS total_regs
      FROM events GROUP BY event_level`);
    const [catStats]   = await db.query(`
      SELECT category, COUNT(*) AS count FROM events GROUP BY category`);
    const [revenue]    = await db.query(`
      SELECT DATE_FORMAT(registered_at,'%Y-%m') AS month,
             COALESCE(SUM(total_paid),0) AS rev
      FROM registrations WHERE payment_status='paid'
      GROUP BY month ORDER BY month DESC LIMIT 6`);
    const [announcements] = await db.query(
      'SELECT * FROM announcements ORDER BY published_at DESC LIMIT 5');

    res.render('admin/dashboard', {
      title: 'Admin Dashboard', stats, events, recentRegs,
      levelStats, catStats, revenue, announcements
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Error loading dashboard.');
    res.redirect('/admin/dashboard');
  }
});

// ─────────────────────────────────────────────────────────
//  Events CRUD
// ─────────────────────────────────────────────────────────
router.get('/events', async (req, res) => {
  const { q, level, category, status } = req.query;
  let where = ['1=1']; const params = [];
  if (q)       { where.push('(e.title LIKE ? OR e.organizer_name LIKE ?)'); params.push(`%${q}%`,`%${q}%`); }
  if (level)   { where.push('e.event_level=?'); params.push(level); }
  if (category){ where.push('e.category=?'); params.push(category); }
  if (status)  { where.push('e.status=?'); params.push(status); }

  const [events] = await db.query(
    `SELECT e.*, c.flag, u.name AS uni_name,
            (e.max_capacity-e.registered_count) AS spots_left,
            ROUND((e.registered_count/e.max_capacity)*100,1) AS fill_pct
     FROM events e JOIN countries c ON e.country_code=c.code
     LEFT JOIN universities u ON e.organizer_university=u.id
     WHERE ${where.join(' AND ')} ORDER BY e.created_at DESC`, params);

  res.render('admin/events', {
    title: 'Manage Events', events, filters: req.query,
    levels:     ['Intracollegiate','Intercollegiate','State','National','International'],
    categories: ['Technical','Cultural','Sports','Academic','Science','Law','Management']
  });
});

router.get('/events/create', async (req, res) => {
  const [univs]    = await db.query('SELECT * FROM universities ORDER BY name');
  const [countries]= await db.query('SELECT * FROM countries ORDER BY name');
  const [states]   = await db.query('SELECT * FROM states ORDER BY name');
  res.render('admin/event-form', {
    title: 'Create Event', event: null, univs, countries, states,
    levels:     ['Intracollegiate','Intercollegiate','State','National','International'],
    categories: ['Technical','Cultural','Sports','Academic','Science','Law','Management','Other']
  });
});

router.post('/events/create', async (req, res) => {
  try {
    const {
      title, category, event_level, description, organizer_name, organizer_university,
      country_code, state_id, city, venue, hall,
      start_date, end_date, reg_deadline, reg_fee, prize_pool, max_capacity,
      prize_1, prize_2, prize_3, tags, status, latitude, longitude,
      registration_required, eligibility, team_size, rules, highlights,
      website_url, brochure_url, contact_name, contact_email, contact_phone,
      is_featured, notify_preferences, notify_followers
    } = req.body;

    const prizeStructure = JSON.stringify({ '1st': prize_1||'', '2nd': prize_2||'', '3rd': prize_3||'' });
    const regRequired = registration_required || 'yes';
    const paymentRequired = regRequired === 'yes' && parseFloat(reg_fee||0) > 0 ? 1 : 0;
    const featured = is_featured ? 1 : 0;

    // Process banner image
    let bannerImage = null;
    if (req.files && req.files.banner_image) {
      const file  = req.files.banner_image;
      const fname = `banner_${Date.now()}.webp`;
      const fpath = path.join(__dirname, '../../public/img/uploads/', fname);
      await sharp(file.tempFilePath).resize(1200, 500).webp({ quality: 85 }).toFile(fpath);
      bannerImage = `/img/uploads/${fname}`;
    }

    // Process poster image (portrait 3:4)
    let posterImage = null;
    if (req.files && req.files.poster_image) {
      const file  = req.files.poster_image;
      const fname = `poster_${Date.now()}.webp`;
      const fpath = path.join(__dirname, '../../public/img/uploads/', fname);
      await sharp(file.tempFilePath).resize(600, 800, { fit: 'cover' }).webp({ quality: 88 }).toFile(fpath);
      posterImage = `/img/uploads/${fname}`;
    }

    // If no banner but has poster, use poster as banner too
    if (!bannerImage && posterImage) bannerImage = posterImage;

    const [result] = await db.query(
      `INSERT INTO events
       (title,category,event_level,registration_required,description,
        organizer_name,organizer_university,
        country_code,state_id,city,venue,hall,
        start_date,end_date,reg_deadline,
        reg_fee,prize_pool,max_capacity,prize_structure,tags,status,
        banner_image,poster_image,
        latitude,longitude,payment_required,
        eligibility,team_size,rules,highlights,
        website_url,brochure_url,
        contact_name,contact_email,contact_phone,
        is_featured,created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [title,category,event_level,regRequired,description,
       organizer_name,organizer_university||null,
       country_code,state_id||null,city,venue,hall,
       start_date,end_date,reg_deadline,
       reg_fee||0,prize_pool||0,max_capacity||200,prizeStructure,tags||null,status||'active',
       bannerImage,posterImage,
       latitude||null,longitude||null,paymentRequired,
       eligibility||null,team_size||null,rules||null,highlights||null,
       website_url||null,brochure_url||null,
       contact_name||null,contact_email||null,contact_phone||null,
       featured,req.session.admin.id]);

    const newEventId = result.insertId;
    let notifCount = 0;

    // 1) Notify students whose preferences match
    if (notify_preferences) {
      const [prefStudents] = await db.query(
        `SELECT DISTINCT s.id, s.email, s.name FROM students s
         WHERE s.notif_email=1 AND s.is_active=1
           AND (JSON_CONTAINS(s.pref_categories, ?) OR JSON_LENGTH(s.pref_categories)=0)
           AND (JSON_CONTAINS(s.pref_levels, ?) OR JSON_LENGTH(s.pref_levels)=0)`,
        [JSON.stringify(category), JSON.stringify(event_level)]);
      if (prefStudents.length) {
        mailer.sendNewEventNotification(
          prefStudents.map(s => s.email),
          { title, category, event_level, start_date, city, venue, reg_fee, id: newEventId }
        ).catch(console.warn);
        // In-app notifications
        for (const s of prefStudents) {
          await db.query(
            `INSERT INTO notifications (student_id,title,message,type,link) VALUES(?,?,?,?,?)`,
            [s.id, `🆕 New Event: ${title}`,
             `${category} · ${event_level} · ${city} · ${regRequired==='no'?'Open Entry':'Register Now'}`,
             'event_new', `/events/${newEventId}`]);
        }
        notifCount += prefStudents.length;
      }
    }

    // 2) Notify students following the organizer university
    if (notify_followers && organizer_university) {
      const [followers] = await db.query(
        `SELECT DISTINCT s.id, s.email, s.name FROM students s
         JOIN college_follows cf ON cf.student_id=s.id
         WHERE cf.university_id=? AND s.is_active=1`,
        [organizer_university]);
      if (followers.length) {
        const [uniRow] = await db.query('SELECT name FROM universities WHERE id=?', [organizer_university]);
        const uniName = uniRow[0]?.name || organizer_name;
        mailer.sendCollegeEventNotification(
          followers.map(s => s.email),
          { title, category, event_level, start_date, city, venue, reg_fee, id: newEventId, uniName }
        ).catch(console.warn);
        for (const s of followers) {
          await db.query(
            `INSERT IGNORE INTO notifications (student_id,title,message,type,link) VALUES(?,?,?,?,?)`,
            [s.id, `🏛 ${uniName} posted: ${title}`,
             `A college you follow posted a new ${category} event · ${event_level}`,
             'college_event', `/events/${newEventId}`]);
        }
        notifCount += followers.length;
      }
    }

    req.flash('success', `✅ Event "${title}" posted! ${notifCount} students notified.`);
    res.redirect('/admin/events');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Error creating event: ' + err.message);
    res.redirect('/admin/events/create');
  }
});

router.get('/events/:id/edit', async (req, res) => {
  const [[event]]  = await db.query('SELECT * FROM events WHERE id=?', [req.params.id]);
  if (!event) { req.flash('error','Event not found'); return res.redirect('/admin/events'); }
  event.prize_structure = event.prize_structure ? JSON.parse(event.prize_structure) : {};
  const [univs]    = await db.query('SELECT * FROM universities ORDER BY name');
  const [countries]= await db.query('SELECT * FROM countries ORDER BY name');
  const [states]   = await db.query('SELECT * FROM states ORDER BY name');
  res.render('admin/event-form', {
    title: 'Edit Event', event, univs, countries, states,
    levels:     ['Intracollegiate','Intercollegiate','State','National','International'],
    categories: ['Technical','Cultural','Sports','Academic','Science','Law','Management','Other']
  });
});

router.post('/events/:id/edit', async (req, res) => {
  try {
    const {
      title,category,event_level,registration_required,description,
      organizer_name,organizer_university,
      country_code,state_id,city,venue,hall,
      start_date,end_date,reg_deadline,
      reg_fee,prize_pool,max_capacity,prize_1,prize_2,prize_3,tags,status,
      eligibility,team_size,rules,highlights,website_url,brochure_url,
      contact_name,contact_email,contact_phone,is_featured
    } = req.body;

    const prizeStructure = JSON.stringify({'1st':prize_1||'','2nd':prize_2||'','3rd':prize_3||''});
    const regRequired = registration_required || 'yes';
    const paymentRequired = regRequired==='yes' && parseFloat(reg_fee||0)>0 ? 1 : 0;
    const featured = is_featured ? 1 : 0;

    let extraSet = '';
    if (req.files && req.files.banner_image) {
      const file=req.files.banner_image, fname=`banner_${Date.now()}.webp`;
      const fpath=path.join(__dirname,'../../public/img/uploads/',fname);
      await sharp(file.tempFilePath).resize(1200,500).webp({quality:85}).toFile(fpath);
      extraSet += `, banner_image='/img/uploads/${fname}'`;
    }
    if (req.files && req.files.poster_image) {
      const file=req.files.poster_image, fname=`poster_${Date.now()}.webp`;
      const fpath=path.join(__dirname,'../../public/img/uploads/',fname);
      await sharp(file.tempFilePath).resize(600,800,{fit:'cover'}).webp({quality:88}).toFile(fpath);
      extraSet += `, poster_image='/img/uploads/${fname}'`;
    }

    await db.query(
      `UPDATE events SET
       title=?,category=?,event_level=?,registration_required=?,description=?,
       organizer_name=?,organizer_university=?,
       country_code=?,state_id=?,city=?,venue=?,hall=?,
       start_date=?,end_date=?,reg_deadline=?,
       reg_fee=?,prize_pool=?,max_capacity=?,prize_structure=?,tags=?,status=?,
       payment_required=?,eligibility=?,team_size=?,rules=?,highlights=?,
       website_url=?,brochure_url=?,contact_name=?,contact_email=?,contact_phone=?,
       is_featured=?${extraSet}
       WHERE id=?`,
      [title,category,event_level,regRequired,description,
       organizer_name,organizer_university||null,
       country_code,state_id||null,city,venue,hall,
       start_date,end_date,reg_deadline,
       reg_fee||0,prize_pool||0,max_capacity||200,prizeStructure,tags||null,status||'active',
       paymentRequired,eligibility||null,team_size||null,rules||null,highlights||null,
       website_url||null,brochure_url||null,contact_name||null,contact_email||null,contact_phone||null,
       featured,
       req.params.id]);

    req.flash('success','✅ Event updated successfully!');
    res.redirect('/admin/events');
  } catch(err) {
    console.error(err);
    req.flash('error','Update failed: '+err.message);
    res.redirect(`/admin/events/${req.params.id}/edit`);
  }
});

router.post('/events/:id/delete', async (req, res) => {
  await db.query('DELETE FROM events WHERE id=?', [req.params.id]);
  req.flash('success', '🗑️ Event deleted.');
  res.redirect('/admin/events');
});

// ─────────────────────────────────────────────────────────
//  Registrations
// ─────────────────────────────────────────────────────────
router.get('/registrations', async (req, res) => {
  const { event_id, q } = req.query;
  let where = ['1=1']; const params = [];
  if (event_id) { where.push('r.event_id=?'); params.push(event_id); }
  if (q) { where.push('(r.student_name LIKE ? OR r.booking_id LIKE ? OR r.student_email LIKE ?)');
    params.push(`%${q}%`,`%${q}%`,`%${q}%`); }

  const [registrations] = await db.query(
    `SELECT r.*, e.title AS event_title, e.event_level, e.category
     FROM registrations r JOIN events e ON r.event_id=e.id
     WHERE ${where.join(' AND ')} ORDER BY r.registered_at DESC`,params);

  const [events] = await db.query('SELECT id, title FROM events ORDER BY title');

  const totals = registrations.reduce((acc, r) => {
    acc.count++;
    acc.revenue += parseFloat(r.total_paid || 0);
    return acc;
  }, { count: 0, revenue: 0 });

  res.render('admin/registrations', {
    title: 'Registrations', registrations, events, filters: req.query, totals
  });
});

// Mark attendance
router.post('/registrations/:id/attend', async (req, res) => {
  await db.query('UPDATE registrations SET attendance_marked=1,status="attended" WHERE id=?',[req.params.id]);
  res.json({ success: true });
});

// ─────────────────────────────────────────────────────────
//  Winners
// ─────────────────────────────────────────────────────────
router.get('/winners', async (req, res) => {
  const [events] = await db.query(
    `SELECT e.*, COUNT(w.id) AS winner_count
     FROM events e LEFT JOIN winners w ON e.id=w.event_id
     WHERE e.status='completed' OR e.end_date < CURDATE()
     GROUP BY e.id ORDER BY e.end_date DESC`);
  const [winners] = await db.query(
    `SELECT w.*, s.name AS student_name, s.email,
            u.name AS college, e.title AS event_title
     FROM winners w
     JOIN students s ON w.student_id=s.id
     LEFT JOIN universities u ON s.university_id=u.id
     JOIN events e ON w.event_id=e.id
     ORDER BY w.announced_at DESC LIMIT 20`);
  res.render('admin/winners', { title: 'Winners', events, winners });
});

router.post('/winners/announce', async (req, res) => {
  const { event_id, student_id, rank, prize_name, prize_value } = req.body;
  try {
    await db.query(
      'INSERT INTO winners(event_id,student_id,rank,prize_name,prize_value,announced_by) VALUES(?,?,?,?,?,?)',
      [event_id, student_id, rank, prize_name, prize_value||0, req.session.admin.id]);

    await db.query(`UPDATE events SET status='completed' WHERE id=?`, [event_id]);

    // Get student email
    const [[st]] = await db.query(
      'SELECT s.*, u.name AS college FROM students s LEFT JOIN universities u ON s.university_id=u.id WHERE s.id=?',
      [student_id]);
    const [[ev]] = await db.query('SELECT title FROM events WHERE id=?', [event_id]);

    if (st) {
      mailer.sendWinnerAnnouncement(st.email, {
        studentName: st.name, rank, prize: prize_name,
        eventTitle: ev?.title || '', collegeName: st.college || ''
      }).catch(console.warn);
    }

    // Create announcement
    await db.query(
      'INSERT INTO announcements(title,content,event_id,type,created_by) VALUES(?,?,?,?,?)',
      [`🏆 Winner Announced: ${ev?.title}`,
       `${['🥇','🥈','🥉'][rank-1]||'🏆'} Rank #${rank} goes to ${st?.name} – Prize: ${prize_name}`,
       event_id, 'winner', req.session.admin.id]);

    req.flash('success', `🏆 Winner announced! Email sent to ${st?.name}.`);
    res.redirect('/admin/winners');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Error: ' + err.message);
    res.redirect('/admin/winners');
  }
});

// ─────────────────────────────────────────────────────────
//  Students
// ─────────────────────────────────────────────────────────
router.get('/students', async (req, res) => {
  const [students] = await db.query(
    `SELECT s.*, u.name AS uni_name, c.name AS country_name, c.flag,
            COUNT(DISTINCT r.id) AS reg_count
     FROM students s
     LEFT JOIN universities u ON s.university_id=u.id
     LEFT JOIN countries c ON s.country_code=c.code
     LEFT JOIN registrations r ON s.id=r.student_id
     GROUP BY s.id ORDER BY s.created_at DESC`);
  res.render('admin/students', { title: 'Students', students });
});

// ─────────────────────────────────────────────────────────
//  Announcements
// ─────────────────────────────────────────────────────────
router.get('/announcements', async (req, res) => {
  const [announcements] = await db.query(
    'SELECT a.*, e.title AS event_title FROM announcements a LEFT JOIN events e ON a.event_id=e.id ORDER BY a.published_at DESC');
  const [events] = await db.query('SELECT id, title FROM events ORDER BY title');
  res.render('admin/announcements', { title: 'Announcements', announcements, events });
});

router.post('/announcements/create', async (req, res) => {
  const { title, content, event_id, type, target_country, is_pinned } = req.body;
  await db.query(
    'INSERT INTO announcements(title,content,event_id,type,target_country,is_pinned,created_by) VALUES(?,?,?,?,?,?,?)',
    [title,content,event_id||null,type||'general',target_country||null,is_pinned?1:0,req.session.admin.id]);
  req.flash('success','📢 Announcement published!');
  res.redirect('/admin/announcements');
});

module.exports = router;
