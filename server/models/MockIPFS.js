const mongoose = require('mongoose');

const MockIPFSSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cid: {
    type: String,
    required: true,
    unique: true
  },
  data: {
    type: String,
    required: true
  },
  // Present only for off-chain reports signed by the author's wallet.
  proof: {
    type: new mongoose.Schema({
      doctorWallet: { type: String, required: true },
      patientHashId: { type: String, required: true },
      origin: { type: String, required: true },
      signature: { type: String, required: true }
    }, { _id: false }),
    default: undefined
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('MockIPFS', MockIPFSSchema);
