const mongoose = require('mongoose');

const VerificationRequestSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  role: {
    type: String,
    required: true, // Expected DOCTOR or NURSE
  },
  status: {
    type: String,
    enum: ['Pending', 'Verified', 'Rejected'],
    default: 'Pending',
  },
  documents: [{
    title: { type: String },
    url: { type: String } // e.g., IPFS link or local link
  }]
}, { timestamps: true });

module.exports = mongoose.model('VerificationRequest', VerificationRequestSchema);
