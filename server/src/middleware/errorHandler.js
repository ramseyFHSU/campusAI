const { isProduction } = require('../config/env');
const { removeFile } = require('./upload');

/**
 * Central error handler. Client mistakes get a clear 4xx message; anything
 * unexpected is logged on the server and answered with a generic 500 so
 * internals (stack traces, database messages) are never sent to the browser.
 */
module.exports = function errorHandler(err, req, res, _next) {
  // A request that failed must not leave its uploaded file behind.
  if (req.file) removeFile(req.file.path);

  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = err.kind === 'ObjectId' ? 'That link is not valid.' : `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    status = 409;
    message = err.keyPattern?.email ? 'That email address is already in use.' : 'That value already exists.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'The request body is not valid JSON.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'The request is too large.';
  }

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
    return res.status(status).json({
      message: 'Something went wrong on our side. Please try again.',
      ...(!isProduction() && { detail: err.message, stack: err.stack }),
    });
  }

  res.status(status).json({ message, ...(err.errors && Array.isArray(err.errors) && { errors: err.errors }) });
};
