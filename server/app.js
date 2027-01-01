const express = require('express');
const path = require('node:path');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const frontend = path.resolve(__dirname, '../client/dist');

function createApp({ registry = null } = {}) {
  const app = express();
  app.locals.registry = registry;
  const production = process.env.NODE_ENV === 'production';
  if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS));
  app.use(helmet({
    strictTransportSecurity: production,
    contentSecurityPolicy: { directives: {
      'upgrade-insecure-requests': production ? [] : null,
      'frame-ancestors': ["'none'"],
      'connect-src': ["'self'"]
    } }
  }));
  app.get('/healthz', (_req, res) => res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD'].includes(req.method)) {
      const origin = req.get('origin');
      if (req.get('x-vaidya-client') !== 'web' ||
          (origin && process.env.APP_ORIGIN && origin !== process.env.APP_ORIGIN)) {
        return res.status(403).json({ msg: 'Request origin not allowed.' });
      }
    }
    next();
  }, cookieParser(), express.json({ limit: '100kb' }));

  for (const route of ['auth', 'appointments', 'ipfs', 'reports', 'verification', 'hospitals']) {
    app.use('/api/' + route, require('./routes/' + route));
  }
  app.use('/api/admin', require('./routes/admin'));
  app.use('/api', (_req, res) => res.status(404).json({ msg: 'Unknown API route.' }));

  app.use(express.static(frontend, { index: false }));
  app.get('*', (_req, res) => res.sendFile(path.join(frontend, 'index.html')));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    res.status(status).json({ msg: status === 500 ? 'Server error. Please retry.' : 'Invalid request.' });
  });
  return app;
}

module.exports = { createApp, frontend };
