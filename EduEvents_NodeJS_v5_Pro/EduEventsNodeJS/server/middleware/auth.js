// server/middleware/auth.js
// Guards for admin and student routes

exports.requireAdmin = (req, res, next) => {
  if (req.session && req.session.admin) return next();
  req.flash('error', 'Please login as Admin first.');
  res.redirect('/auth/admin/login');
};

exports.requireStudent = (req, res, next) => {
  if (req.session && req.session.student) return next();
  req.flash('error', 'Please login to continue.');
  res.redirect('/auth/login');
};

exports.redirectIfAdmin = (req, res, next) => {
  if (req.session && req.session.admin) return res.redirect('/admin/dashboard');
  next();
};

exports.redirectIfStudent = (req, res, next) => {
  if (req.session && req.session.student) return res.redirect('/student/dashboard');
  next();
};
