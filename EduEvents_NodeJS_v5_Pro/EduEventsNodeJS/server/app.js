// server/app.js
// ════════════════════════════════════════════════════════
//   EduEvents – Main Express Application
//   College Event Management System v3
// ════════════════════════════════════════════════════════

require('dotenv').config();
const express      = require('express');
const session      = require('express-session');
const flash        = require('connect-flash');
const fileUpload   = require('express-fileupload');
const morgan       = require('morgan');
const helmet       = require('helmet');
const compression  = require('compression');
const path         = require('path');
const http         = require('http');
const { Server }   = require('socket.io');
const cron         = require('node-cron');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: '*' } });

// ── Make io available in routes ──────────────────────────
app.set('io', io);

// ── View engine ──────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// ── Security & compression ───────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());

// ── Logging ──────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// ── Static files ─────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../public')));

// ── Body parsing ─────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── File upload ──────────────────────────────────────────
app.use(fileUpload({
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
  useTempFiles: true,
  tempFileDir: '/tmp/',
  createParentPath: true
}));

// ── Session ──────────────────────────────────────────────
app.use(session({
  secret: process.env.SESSION_SECRET || 'eduevents_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000   // 24 hours
  }
}));

// ── Flash messages ───────────────────────────────────────
app.use(flash());

// ── Global template locals ───────────────────────────────
app.use((req, res, next) => {
  res.locals.success     = req.flash('success');
  res.locals.error       = req.flash('error');
  res.locals.admin       = req.session.admin  || null;
  res.locals.student     = req.session.student || null;
  res.locals.currentPath = req.path;
  res.locals.appName     = process.env.APP_NAME || 'EduEvents';
  next();
});

// ── Routes ───────────────────────────────────────────────
app.use('/',          require('./routes/home'));
app.use('/auth',      require('./routes/auth'));
app.use('/events',    require('./routes/events'));
app.use('/student',   require('./routes/student'));
app.use('/admin',     require('./routes/admin'));
app.use('/payment',   require('./routes/payment'));
app.use('/api',       require('./routes/api'));
app.use('/pdf',       require('./routes/pdf'));

// ── 404 ──────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page Not Found' });
});

// ── Error handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).render('error', { title: 'Server Error', error: err.message });
});

// ── Socket.IO – Real-time notifications ──────────────────
const connectedStudents = new Map(); // studentId → socketId

io.on('connection', (socket) => {
  socket.on('register_student', (studentId) => {
    connectedStudents.set(String(studentId), socket.id);
    socket.studentId = studentId;
  });

  socket.on('disconnect', () => {
    if (socket.studentId) connectedStudents.delete(String(socket.studentId));
  });
});

// Helper: push notification to specific student
app.locals.notifyStudent = (studentId, notification) => {
  const sid = connectedStudents.get(String(studentId));
  if (sid) io.to(sid).emit('notification', notification);
};

// Helper: broadcast to all connected students
app.locals.broadcast = (notification) => {
  io.emit('notification', notification);
};

// ── Cron: Registration deadline reminders (daily 9 AM) ───
cron.schedule('0 9 * * *', async () => {
  try {
    const db = require('./config/db');
    const mailer = require('./utils/mailer');

    // Events closing in 2 days
    const [events] = await db.query(`
      SELECT e.*, GROUP_CONCAT(s.email) AS emails
      FROM events e
      JOIN registrations r ON r.event_id = e.id
      JOIN students s ON s.id = r.student_id
      WHERE e.reg_deadline = DATE_ADD(CURDATE(), INTERVAL 2 DAY)
        AND e.status = 'active' AND r.status = 'confirmed'
      GROUP BY e.id
    `);

    for (const ev of events) {
      if (ev.emails) {
        const emailList = ev.emails.split(',');
        for (const email of emailList) {
          await mailer.sendDeadlineReminder(email, ev.title, ev.reg_deadline);
        }
      }
    }
    console.log(`⏰ Sent deadline reminders for ${events.length} events`);
  } catch (err) {
    console.error('Cron error:', err.message);
  }
});

// ── Start server ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🎓 EduEvents running at http://localhost:${PORT}`);
  console.log(`   Admin:   http://localhost:${PORT}/admin`);
  console.log(`   Student: http://localhost:${PORT}/auth/login\n`);
});

module.exports = { app, io };
