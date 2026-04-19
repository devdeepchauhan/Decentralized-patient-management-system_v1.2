const mongoose = require('mongoose');

const OTPVerificationSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
  },
  otp: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    required: true,
  }
});

// Avoid duplicate code via an index that expires documents automatically (optional, but good practice).
// The user requests an expiry timer.

module.exports = mongoose.model('OTPVerification', OTPVerificationSchema);
