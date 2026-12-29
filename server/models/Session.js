const mongoose = require('mongoose');

module.exports = mongoose.model('Session', new mongoose.Schema({
  _id: String, // digest of the opaque cookie
  email: { type: String, required: true },
  role: { type: String, required: true },
  userId: mongoose.Schema.Types.ObjectId,
  ownerVersion: String,
  expiresAt: { type: Date, required: true, expires: 0 }
}));
