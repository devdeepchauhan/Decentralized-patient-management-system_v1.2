const { id, verifyMessage, ZeroAddress } = require('ethers');
const { reportMessage } = require('./reportMessage.mjs');

function validProof({ data, doctor, cid, proof }) {
  try {
    const message = reportMessage(id, {
      origin: proof.origin, doctorId: String(doctor), patientHashId: proof.patientHashId, cid, data
    });
    const signer = verifyMessage(message, proof.signature);
    return signer !== ZeroAddress && signer.toLowerCase() === proof.doctorWallet.toLowerCase();
  } catch {
    return false;
  }
}

module.exports = validProof;
