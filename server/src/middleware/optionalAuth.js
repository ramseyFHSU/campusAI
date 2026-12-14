const { resolveUser } = require('./auth');

/** Attach req.user when a valid token is present; otherwise continue as a guest. */
module.exports = async function optionalAuth(req, _res, next) {
  try {
    const user = await resolveUser(req);
    if (user) req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
