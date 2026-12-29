const mongoose = require('mongoose');

// A separate collection leaves legacy plaintext codes unusable.
module.exports = mongoose.model('LoginChallenge', new mongoose.Schema({
  _id: String, // canonical email, one pending challenge per address
  challenge: { type: String, required: true, unique: true },
  codeDigest: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  ownerVersion: String,
  userId: mongoose.Schema.Types.ObjectId,
  registration: {
    name: String, role: String, password: String, walletAddress: String
  },
  expiresAt: { type: Date, required: true, expires: 0 }
}));
