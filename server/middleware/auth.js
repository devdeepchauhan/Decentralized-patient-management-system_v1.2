const crypto = require('node:crypto');
const User = require('../models/User');
const Session = require('../models/Session');
const { owner, normalizeEmail } = require('../config');

const roles = ['PATIENT', 'DOCTOR', 'NURSE', 'STAFF'];
const cookieOptions = () => ({
  httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/api'
});
const digest = value => crypto.createHmac('sha256', process.env.AUTH_SECRET).update(value).digest('hex');
const ownerVersion = () => digest('owner:' + owner().email + ':' + process.env.ADMIN_PASSWORD_HASH);

function publicUser(user) {
  const { id, email, name, role, hashId, walletAddress, isVerified } = user;
  return { id, email, name, role, hashId, walletAddress, isVerified };
}

async function issueSession(req, res, user) {
  const value = crypto.randomBytes(32).toString('hex');
  const maxAge = user.role === 'ADMIN' ? 3600000 : 8 * 3600000;
  if (req.cookies.session) await Session.deleteOne({ _id: digest(req.cookies.session) });
  await Session.create({
    _id: digest(value), role: user.role, email: normalizeEmail(user.email),
    ...(user.role === 'ADMIN' ? { ownerVersion: ownerVersion() } : { userId: user.id }),
    expiresAt: new Date(Date.now() + maxAge)
  });
  res.cookie('session', value, { ...cookieOptions(), maxAge });
}

async function auth(req, res, next) {
  const deny = () => res.status(401).json({ msg: 'Please sign in again.' });
  try {
    const value = req.cookies.session;
    if (!value) return deny();
    const session = await Session.findOne({ _id: digest(value), expiresAt: { $gt: new Date() } });
    if (!session) return deny();

    if (session.role === 'ADMIN') {
      if (session.userId || session.email !== owner().email || session.ownerVersion !== ownerVersion()) return deny();
      req.user = owner();
    } else {
      if (!roles.includes(session.role) || session.email === owner().email) return deny();
      const user = await User.findById(session.userId).select('-password');
      if (!user || user.role !== session.role || normalizeEmail(user.email) !== session.email) return deny();
      req.user = publicUser(user);
    }
    next();
  } catch (error) {
    next(error);
  }
}

function roleCheck(allowed) {
  return (req, res, next) => {
    if (!allowed.includes(req.user?.role)) return res.status(403).json({ msg: 'Access denied.' });
    next();
  };
}

function verifiedCheck(req, res, next) {
  if (['DOCTOR', 'NURSE'].includes(req.user.role) && !req.user.isVerified) {
    return res.status(403).json({ msg: 'Professional verification is required.' });
  }
  next();
}

module.exports = { auth, roleCheck, verifiedCheck, issueSession, cookieOptions, digest, ownerVersion, publicUser, roles };
