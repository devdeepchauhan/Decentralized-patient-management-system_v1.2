const express = require('express');
const { randomBytes } = require('node:crypto');
const { rateLimit } = require('express-rate-limit');
const { auth, roleCheck } = require('../middleware/auth');
const User = require('../models/User');
const Reports = require('../models/MockIPFS');
const validProof = require('../utils/validProof');
const { encodeSummary } = require('../utils/reportChain');

const router = express.Router();
const publicLimit = rateLimit({ windowMs: 60000, limit: 90 });
const publishLimit = rateLimit({ windowMs: 60000, limit: 5, keyGenerator: req => req.user.id });
const unavailable = res => res.status(503).json({ msg: 'The report network is unavailable. Try again later.' });

// These two endpoints read directly from the chain. Never join a private collection.
router.get('/', publicLimit, async (req, res) => {
  const registry = req.app.locals.registry;
  const offset = req.query.offset ?? '0';
  if (typeof offset !== 'string' || !/^\d{1,8}$/.test(offset)) return res.sendStatus(400);
  if (!registry) return res.json({ target: null, reports: [], total: 0 });
  try {
    const page = await registry.list(Number(offset));
    res.json({ target: registry.target, ...page });
  } catch { unavailable(res); }
});

router.get('/:id', publicLimit, async (req, res) => {
  const registry = req.app.locals.registry;
  if (!/^0x[a-fA-F0-9]{64}$/.test(req.params.id)) return res.sendStatus(400);
  if (!registry) return unavailable(res);
  try {
    const report = await registry.read(req.params.id);
    if (!report) return res.status(404).json({ msg: 'No public report with that ID.' });
    res.json({ target: registry.target, report });
  } catch { unavailable(res); }
});

router.post('/publish', auth, roleCheck(['PATIENT']), publishLimit, async (req, res, next) => {
  const registry = req.app.locals.registry;
  if (!registry) return unavailable(res);
  const { consent, cid, chainId, contract, summary } = req.body || {};
  if (consent !== true || typeof cid !== 'string' || !/^DOC-[0-9a-f]{32}$/.test(cid) ||
      !encodeSummary(summary) || chainId !== registry.target.chainId || contract !== registry.target.contract) {
    return res.status(400).json({ msg: 'Review the summary and network, then confirm publication.' });
  }
  try {
    const owner = { patient: req.user.id, cid };
    const record = await Reports.findOne(owner);
    if (!record) return res.sendStatus(404);
    if (!validProof(record) || record.proof.patientHashId !== req.user.hashId) return res.sendStatus(403);
    const draft = JSON.parse(record.data).summary;
    if (!encodeSummary(draft) || !Object.keys(draft).every(key => draft[key] === summary[key])) {
      return res.status(409).json({ msg: 'The summary has changed. Review it again.' });
    }
    const approved = await User.exists({ _id: record.doctor, role: 'DOCTOR', isVerified: true,
      walletAddress: record.proof.doctorWallet });
    if (!approved) return res.status(403).json({ msg: 'Doctor verification required.' });

    // Claim once before broadcasting. Recover an interrupted submission using the
    // same public ID. The contract also refuses a second write of the same ID.
    const previous = record.publication;
    if (previous && (previous.chainId !== chainId || previous.contract !== contract)) {
      return res.status(409).json({ msg: 'This report belongs to another deployment.' });
    }
    if (previous?.confirmed) return res.json(previous);
    const now = new Date();
    const claim = previous
      ? { 'publication.publicId': previous.publicId, 'publication.confirmed': false,
          'publication.attemptedAt': { $lt: new Date(now.getTime() - 60000) } }
      : { publication: { $exists: false } };
    const update = previous ? { 'publication.attemptedAt': now } : {
      publication: { publicId: '0x' + randomBytes(32).toString('hex'), chainId, contract,
        consentedAt: now, attemptedAt: now, confirmed: false }
    };
    const claimed = await Reports.findOneAndUpdate({ ...owner, ...claim, data: record.data,
      'proof.signature': record.proof.signature }, { $set: update }, { returnDocument: 'after' });
    if (!claimed) return res.status(409).json({ msg: 'Publication in progress. Check again in a minute.' });

    const { publicId, txHash } = claimed.publication;
    let result;
    try {
      result = await registry.publish(publicId, draft, txHash);
    } catch {
      return res.status(503).json({ msg: 'Publication could not be confirmed. Check status before retrying in a minute.' });
    }
    const saved = await Reports.findOneAndUpdate({ ...owner, 'publication.publicId': publicId },
      { $set: { 'publication.txHash': result.txHash, 'publication.confirmed': result.confirmed } }, { returnDocument: 'after' });
    res.status(result.confirmed ? 200 : 202).json(saved.publication);
  } catch (err) { next(err); }
});

module.exports = router;
