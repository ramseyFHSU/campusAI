const path = require('path');

const PLACEHOLDER_SECRETS = new Set([
  'change-me',
  'changeme',
  'secret',
  'your-secret',
  'replace-with-a-long-random-string',
]);

const isProduction = () => process.env.NODE_ENV === 'production';

/**
 * Browser origins allowed to call the API (comma-separated CLIENT_ORIGIN).
 * Development defaults to the Vite dev server. Production has no default:
 * with nothing listed, only the app served by this server can call the API.
 */
function clientOrigins() {
  return (process.env.CLIENT_ORIGIN || (isProduction() ? '' : 'http://localhost:5173'))
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

/** Where uploaded files live. Point UPLOAD_DIR at a persistent volume in production. */
function uploadDir() {
  return process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(__dirname, '..', '..', 'uploads');
}

/**
 * Fail fast on configuration that would otherwise surface later as
 * confusing 500s (missing JWT secret) or as a security hole (weak secret
 * in production). Returns a list of human-readable problems.
 */
function findConfigProblems() {
  const problems = [];
  const secret = process.env.JWT_SECRET || '';

  if (!process.env.MONGO_URI) problems.push('MONGO_URI is missing.');
  if (!secret) problems.push('JWT_SECRET is missing.');

  if (isProduction()) {
    if (secret && (secret.length < 32 || PLACEHOLDER_SECRETS.has(secret.toLowerCase()))) {
      problems.push('JWT_SECRET must be a random string of at least 32 characters in production.');
    }
    if (!process.env.CLIENT_ORIGIN && process.env.SERVE_CLIENT !== 'true') {
      problems.push('CLIENT_ORIGIN must list the deployed frontend origin(s) in production.');
    }
  }
  return problems;
}

module.exports = { isProduction, clientOrigins, uploadDir, findConfigProblems };
