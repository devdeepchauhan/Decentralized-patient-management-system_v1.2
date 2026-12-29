// Explicit workstation mode only. The production image does not include this module.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function startLocal(directory = path.join(__dirname, '.local')) {
  const dbPath = path.join(directory, 'mongodb');
  const keyFile = path.join(directory, 'mongo-key');
  fs.mkdirSync(dbPath, { recursive: true, mode: 0o700 });
  if (!fs.existsSync(keyFile)) {
    if (fs.readdirSync(dbPath).length) throw Error('Restore the local mongo-key file before reopening the database.');
    fs.writeFileSync(keyFile, crypto.randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
  }
  const user = 'vaidyaLocal';
  const pass = fs.readFileSync(keyFile, 'utf8').trim();
  if (!/^[a-f0-9]{64}$/.test(pass)) throw Error('Invalid local MongoDB key.');

  // A fixed WiredTiger path keeps the database across launches, including after Ctrl+C.
  const db = await MongoMemoryServer.create({
    binary: { downloadDir: path.join(__dirname, 'node_modules/.cache/mongodb-memory-server') },
    instance: { ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger' },
    auth: { enable: true, customRootName: user, customRootPwd: pass }
  });
  return {
    uri: db.getUri('vaidya'),
    // Wait for journal acknowledgment even when Windows stops the process immediately.
    options: { user, pass, authSource: 'admin', writeConcern: { w: 1, j: true } },
    stop: () => db.stop({ doCleanup: false, force: false })
  };
}

module.exports = { startLocal };
