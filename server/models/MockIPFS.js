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
  // The link between a private record and a random public ID stays in MongoDB.
  publication: {
    type: new mongoose.Schema({
      publicId: { type: String, required: true },
      chainId: { type: Number, required: true },
      contract: { type: String, required: true },
      consentedAt: { type: Date, required: true },
      attemptedAt: { type: Date, required: true },
      txHash: String,
      confirmed: { type: Boolean, default: false }
    }, { _id: false }),
    default: undefined
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

MockIPFSSchema.index({ 'publication.publicId': 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('MockIPFS', MockIPFSSchema);
