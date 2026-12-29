// Shared by the browser and API. Only a digest, never report text or patient
// details, goes to the wallet. The document ID is unique in MongoDB.
export function reportMessage(hash, { origin, doctorId, patientHashId, cid, data }) {
  const digest = hash(JSON.stringify([doctorId, patientHashId, data]));
  return [
    'Vaidya: Sign one consultation report',
    'Site: ' + origin,
    'Document: ' + cid,
    'Report digest: ' + digest,
    'This saves the report in Vaidya. No payment or blockchain transaction.'
  ].join('\n');
}
