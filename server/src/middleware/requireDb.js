const mongoose = require('mongoose');

/** Answer quickly with 503 while the database is unreachable instead of hanging. */
module.exports = function requireDb(_req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  res.set('Retry-After', '10');
  res.status(503).json({ message: 'The service is temporarily unavailable. Please try again shortly.' });
};
