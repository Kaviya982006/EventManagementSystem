// server/routes/auth.js
// Login, register, logout for admin and student

const router = require('express').Router();
const bcrypt = require('bcrypt');
const db     = require('../config/db');
const mailer = require('../utils/mailer');
const { v4: uuidv4 } = require('uuid');

// ─────────────────────────────────────────────────────────
//  STUDENT AUTH
// ─────────────────────────────────────────────────────────

// GET /auth/login
router.get('/login', (req, res) => {
  if (req.session.student) return res.redirect('/student/dashboard');
  res.render('auth/login', { title: 'Student Login' });
});

// POST /auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [[student]] = await db.query(
      'SELECT s.*, u.name AS uni_name FROM students s LEFT JOIN universities u ON s.university_id=u.id WHERE s.email=?',
      [email.toLowerCase().trim()]
    );
    if (!student || !(await bcrypt.compare(password, student.password))) {
      req.flash('error', 'Invalid email or password.');
      return res.redirect('/auth/login');
    }
    if (!student.is_active) {
      req.flash('error', 'Your account has been suspended.');
      return res.redirect('/auth/login');
    }
    // Parse JSON preference fields
    student.pref_levels     = student.pref_levels     ? JSON.parse(student.pref_levels)     : [];
    student.pref_categories = student.pref_categories ? JSON.parse(student.pref_categories) : [];
    req.session.student = student;
    req.flash('success', `Welcome back, ${student.name}! 🎓`);
    res.redirect('/student/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Server error. Please try again.');
    res.redirect('/auth/login');
  }
});

// GET /auth/register
router.get('/register', (req, res) => {
  if (req.session.student) return res.redirect('/student/dashboard');
  db.query('SELECT * FROM universities ORDER BY name').then(([univs]) => {
    db.query('SELECT * FROM countries ORDER BY name').then(([countries]) => {
      res.render('auth/register', { title: 'Student Registration', univs, countries });
    });
  });
});

// POST /auth/register
router.post('/register', async (req, res) => {
  const { name, email, password, phone, roll_no, branch, year_of_study,
          university_id, country_code } = req.body;
  try {
    const [[existing]] = await db.query('SELECT id FROM students WHERE email=?', [email]);
    if (existing) {
      req.flash('error', 'Email already registered. Please login.');
      return res.redirect('/auth/register');
    }
    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO students (name,email,password,phone,roll_no,branch,year_of_study,university_id,country_code)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [name.trim(), email.toLowerCase().trim(), hashed, phone, roll_no, branch,
       year_of_study || null, university_id || null, country_code || 'IN']
    );
    // Send welcome email (non-blocking)
    mailer.sendWelcome(email, name).catch(console.warn);

    req.flash('success', `Welcome to EduEvents, ${name}! 🎓 Please login.`);
    res.redirect('/auth/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed. Please try again.');
    res.redirect('/auth/register');
  }
});

// ─────────────────────────────────────────────────────────
//  ADMIN AUTH
// ─────────────────────────────────────────────────────────

// GET /auth/admin/login
router.get('/admin/login', (req, res) => {
  if (req.session.admin) return res.redirect('/admin/dashboard');
  res.render('auth/admin-login', { title: 'Admin Login' });
});

// POST /auth/admin/login
router.post('/admin/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [[admin]] = await db.query(
      'SELECT * FROM admins WHERE email=? AND is_active=1', [email]
    );
    if (!admin) {
      req.flash('error', 'Invalid admin credentials.');
      return res.redirect('/auth/admin/login');
    }

    // Support plaintext password for initial setup (hash check first, fallback plain)
    const valid = admin.password.startsWith('$2')
      ? await bcrypt.compare(password, admin.password)
      : password === admin.password;

    if (!valid) {
      req.flash('error', 'Invalid admin credentials.');
      return res.redirect('/auth/admin/login');
    }
    await db.query('UPDATE admins SET last_login=NOW() WHERE id=?', [admin.id]);
    delete admin.password;
    req.session.admin = admin;
    req.flash('success', `Welcome back, ${admin.name}!`);
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Server error.');
    res.redirect('/auth/admin/login');
  }
});

// POST /auth/logout
router.post('/logout', (req, res) => {
  const wasAdmin = !!req.session.admin;
  req.session.destroy();
  res.redirect(wasAdmin ? '/auth/admin/login' : '/auth/login');
});

router.get('/logout', (req, res) => {
  const wasAdmin = !!req.session.admin;
  req.session.destroy();
  res.redirect(wasAdmin ? '/auth/admin/login' : '/');
});

module.exports = router;
