function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ message: 'Please log in first.' });
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ message: 'Please log in first.' });
    }
    const userRole = String(req.session.user.role || '').toLowerCase();
    const allowed = roles.map((role) => role.toLowerCase());
    if (!allowed.includes(userRole)) {
      return res.status(403).json({ message: 'Access denied. You do not have permission.' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
