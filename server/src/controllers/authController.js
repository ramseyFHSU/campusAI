const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { body } = require('express-validator');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { removeUpload } = require('../middleware/upload');

// Validate only what a request changed, so accounts created under older,
// looser rules keep working.
const SAVE_CHANGES_ONLY = { validateModifiedOnly: true };

const safeUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar });

// Hash of a random value nobody knows. Comparing against it when the account
// does not exist keeps response time the same for known and unknown emails.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 12);

/**
 * Accounts created before email handling was simplified were stored with
 * provider-specific rewriting applied (Gmail dots and "+tags" removed, and
 * similar). Look those up under the old form so nobody is locked out.
 * express-validator's sanitizer is run on a stand-in request to get it.
 */
async function legacyNormalizedEmail(email) {
  const req = { body: { email } };
  await body('email').normalizeEmail().run(req);
  return req.body.email;
}

async function findUserForLogin(email) {
  const exact = await User.findOne({ email }).select('+password +tokenVersion');
  if (exact) return exact;
  const legacy = await legacyNormalizedEmail(email);
  return legacy && legacy !== email ? User.findOne({ email: legacy }).select('+password +tokenVersion') : null;
}

exports.register = asyncHandler(async (req, res) => {
  // Only these three fields are read: a role sent by the client is ignored.
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw new HttpError(409, 'That email address is already in use.');
  const user = await User.create({ name, email, password });
  res.status(201).json({ user: safeUser(user), token: generateToken(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await findUserForLogin(email);
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !passwordMatches) throw new HttpError(401, 'Incorrect email or password.');
  res.json({ user: safeUser(user), token: generateToken(user) });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found.');
  res.json(safeUser(user));
});

exports.updateMe = asyncHandler(async (req, res) => {
  const updates = {};
  for (const key of ['name', 'email']) if (req.body[key] !== undefined) updates[key] = req.body[key];

  if (updates.email && (await User.exists({ email: updates.email, _id: { $ne: req.user.id } }))) {
    throw new HttpError(409, 'That email address is already in use.');
  }

  const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, { new: true, runValidators: true });
  if (!user) throw new HttpError(404, 'User not found.');
  res.json(safeUser(user));
});

exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a picture to upload.');

  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found.');

  const previous = user.avatar;
  user.avatar = `/uploads/${req.file.filename}`;
  await user.save(SAVE_CHANGES_ONLY);
  await removeUpload(previous);

  res.json(safeUser(user));
});

exports.removeAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found.');

  const previous = user.avatar;
  user.avatar = '';
  await user.save(SAVE_CHANGES_ONLY);
  await removeUpload(previous);

  res.json(safeUser(user));
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select('+password +tokenVersion');
  if (!user) throw new HttpError(404, 'User not found.');

  // 400, not 401: the session is still valid, only the form input is wrong.
  if (!(await user.matchPassword(currentPassword))) throw new HttpError(400, 'Current password is incorrect.');

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // signs out every other session
  await user.save(SAVE_CHANGES_ONLY);

  res.json({ message: 'Password updated.', token: generateToken(user) });
});
