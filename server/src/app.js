const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');

const { clientOrigins, isProduction } = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const requireDb = require('./middleware/requireDb');
const sanitize = require('./middleware/sanitize');
const { UPLOAD_DIR } = require('./middleware/upload');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const toolRoutes = require('./routes/toolRoutes');
const storyRoutes = require('./routes/storyRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.disable('x-powered-by');

// Behind a reverse proxy / load balancer set TRUST_PROXY (usually "1") so the
// real client address is used for rate limiting and logs.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set('trust proxy', Number.isNaN(hops) ? process.env.TRUST_PROXY : hops);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'script-src': ["'self'"],
        'style-src': ["'self'"],
        'font-src': ["'self'"],
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        'media-src': ["'self'", 'blob:'],
        'connect-src': ["'self'"],
        'frame-ancestors': ["'none'"],
        // HTTPS is enforced by the proxy in front of the app plus HSTS.
        'upgrade-insecure-requests': null,
      },
    },
  })
);

app.use(cors({ origin: clientOrigins(), methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));

if (process.env.NODE_ENV !== 'test') app.use(morgan(isProduction() ? 'combined' : 'dev'));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(sanitize);

// User uploads. They are served as inert files: never sniffed, never allowed
// to run script, and loadable by the frontend even when it is on another origin.
app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    index: false,
    dotfiles: 'ignore',
    maxAge: '7d',
    setHeaders: (res) => {
      res.set('Content-Security-Policy', "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox");
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  })
);
app.use('/uploads', (_req, res) => res.status(404).json({ message: 'File not found.' }));

app.get('/api/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({ ok: dbReady, database: dbReady ? 'connected' : 'unavailable' });
});

app.use('/api', requireDb);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tools', toolRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found.' }));

// Optional single-origin deployment: serve the built React app from this
// server. Any non-API path returns index.html so deep links such as
// /stories/123 load directly.
if (process.env.SERVE_CLIENT === 'true') {
  const clientDist = process.env.CLIENT_DIST
    ? path.resolve(process.env.CLIENT_DIST)
    : path.join(__dirname, '..', '..', 'client', 'dist');
  const indexFile = path.join(clientDist, 'index.html');

  if (fs.existsSync(indexFile)) {
    app.use('/assets', express.static(path.join(clientDist, 'assets'), { immutable: true, maxAge: '1y', index: false }));
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(indexFile);
    });
  } else {
    console.warn(`SERVE_CLIENT is true but ${indexFile} was not found. Run "npm run build" in client/.`);
  }
}

app.use((_req, res) => res.status(404).json({ message: 'Not found.' }));
app.use(errorHandler);

module.exports = app;
