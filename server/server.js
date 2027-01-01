const path = require('node:path');
const fs = require('node:fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const { validateConfig } = require('./config');
const { createApp, frontend } = require('./app');
const mail = require('./utils/sendEmail');

const { configuredRegistry } = require('./utils/reportChain');
const local = process.argv.includes('--local');
let database;
let server;

function connectionMessage(error) {
  if (local) return 'Cannot open the local database. Check whether another local instance is already running.';
  if (error.syscall === 'querySrv' || error.syscall === 'queryTxt') {
    return 'MongoDB DNS lookup failed (' + error.code + '). Check that the Atlas cluster is active and copy its current Drivers URI into MONGO_URI.';
  }
  if (error.code === 18 || error.code === 8000) return 'MongoDB authentication failed. Check the database user and password in MONGO_URI.';
  if (error.name === 'MongoParseError') return 'Invalid MONGO_URI format. Check the connection string and URL-encode special characters in credentials.';
  return 'Cannot reach MongoDB. Check the cluster, IP access list and network connection.';
}

async function stop() {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await database?.stop();
}

async function start() {
  validateConfig({ local });
  const production = process.env.NODE_ENV === 'production';
  if ((production || local) && !fs.existsSync(path.join(frontend, 'index.html'))) {
    throw Error('Build the client first with npm --prefix client run build from the repository root.');
  }
  if (local) {
    console.log('Using the separate local database in server/.local. Atlas is not connected.');
    database = await require('./local').startLocal();
  }
  await mongoose.connect(database?.uri ?? process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000, ...database?.options
  }).catch(error => { throw Error(connectionMessage(error)); });
  await mail.verify().catch(() => { throw Error('SMTP verification failed. Check the sender credentials, port and TLS.'); });

  const port = process.env.PORT || 5000;
  const host = production ? '0.0.0.0' : '127.0.0.1';
  await new Promise((resolve, reject) => {
    server = createApp({ registry: configuredRegistry(local) }).listen(port, host, resolve);
    server.once('error', reject);
  });
  console.log(production ? 'Vaidya listening on port ' + port : 'Open http://127.0.0.1:' + port + '/login');
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

start().catch(async error => {
  console.error(error.code === 'EADDRINUSE' ? 'Server port already in use. Stop the other instance first.' : error.message);
  await stop();
  process.exitCode = 1;
});
