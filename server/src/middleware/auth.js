const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Resolve the signed-in user from the Authorization header.
 * Returns null when there is no valid session. The user is re-read from the
 * database so a deleted account, a changed role, or a changed password takes
 * effect on the very next request instead of when the token expires.
 */
async function resolveUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (_error) {
    return null;
  }

  const user = await User.findById(decoded.id).select('role tokenVersion');
  if (!user) return null;
  if ((decoded.tv || 0) !== (user.tokenVersion || 0)) return null;

  return { id: user._id.toString(), role: user.role };
}

async function auth(req, res, next) {
  try {
    const user = await resolveUser(req);
    if (!user) return res.status(401).json({ message: 'Please sign in to continue.' });
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = auth;
module.exports.resolveUser = resolveUser;
