const jwt = require('jsonwebtoken');

/**
 * The token only identifies the user. Role and account status are read from
 * the database on every request (see middleware/auth.js), so role changes and
 * deletions take effect immediately. `tv` lets a password change invalidate
 * tokens issued before it.
 */
module.exports = function generateToken(user) {
  return jwt.sign(
    { id: user._id.toString(), tv: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d', algorithm: 'HS256' }
  );
};
