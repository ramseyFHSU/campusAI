const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

/**
 * In-memory limits: fine for a single server process. If the API runs on
 * several instances, give these a shared store (for example rate-limit-redis).
 */
const limiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...options,
    message: { message: options.message },
  });

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

/** Failed sign-ins for one account from one address. */
exports.loginByAccount = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip)}:${String(req.body?.email || '').toLowerCase().slice(0, 254)}`,
  message: 'Too many sign-in attempts for this account. Please wait 15 minutes and try again.',
});

/** Failed sign-ins from one address across all accounts (credential stuffing). */
exports.loginByAddress = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 100,
  skipSuccessfulRequests: true,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

exports.register = limiter({
  windowMs: ONE_HOUR,
  limit: 20,
  message: 'Too many accounts created from this network. Please try again later.',
});

exports.passwordChange = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  message: 'Too many password attempts. Please wait 15 minutes and try again.',
});

exports.contact = limiter({
  windowMs: ONE_HOUR,
  limit: 10,
  message: 'You have sent several messages recently. Please try again later.',
});

/** Submissions, uploads and comments from one address. */
exports.contributions = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 60,
  message: 'You are submitting too quickly. Please wait a few minutes and try again.',
});
