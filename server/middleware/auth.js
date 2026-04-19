const jwt = require('jsonwebtoken');
const User = require('../models/User');

function auth(req, res, next) {
  const token = req.header('x-auth-token') || req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
}

function roleCheck(roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ msg: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
}

async function verifiedCheck(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (['DOCTOR', 'NURSE'].includes(user.role) && !user.isVerified) {
      return res.status(403).json({ msg: 'Account not verified by admin yet. Please submit your documents.' });
    }
    next();
  } catch (err) {
    res.status(500).json({ msg: 'Server Error' });
  }
}

module.exports = { auth, roleCheck, verifiedCheck };
