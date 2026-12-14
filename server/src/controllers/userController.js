const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { asString, containsRegex, pagination, pageCount } = require('../utils/query');
const { removeUpload } = require('../middleware/upload');

/** There must always be at least one admin left to manage the site. */
async function assertNotLastAdmin(user) {
  if (user.role !== 'admin') return;
  const otherAdmins = await User.countDocuments({ role: 'admin', _id: { $ne: user._id } });
  if (otherAdmins === 0) throw new HttpError(400, 'This is the only admin account. Make another user an admin first.');
}

exports.list = asyncHandler(async (req, res) => {
  const q = asString(req.query.q, 100);
  const filter = q ? { $or: [{ name: containsRegex(q) }, { email: containsRegex(q) }] } : {};
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });

  const [items, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: pageCount(total, limit) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found.');
  res.json(user);
});

exports.update = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found.');

  const { name, email, role } = req.body;

  if (role !== undefined && role !== user.role) {
    if (user._id.toString() === req.user.id) {
      throw new HttpError(400, 'You cannot change your own role. Ask another admin to do it.');
    }
    if (role !== 'admin') await assertNotLastAdmin(user);
    user.role = role;
  }
  if (name !== undefined) user.name = name;
  if (email !== undefined && email !== user.email) {
    if (await User.exists({ email, _id: { $ne: user._id } })) {
      throw new HttpError(409, 'That email address is already in use.');
    }
    user.email = email;
  }

  await user.save({ validateModifiedOnly: true });
  res.json(user);
});

exports.remove = asyncHandler(async (req, res) => {
  if (req.user.id === req.params.id) {
    throw new HttpError(400, 'You cannot delete your own account from the admin panel.');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found.');
  await assertNotLastAdmin(user);

  // The account and its picture go. Tools and stories the person contributed
  // stay published without an author; admins can remove those individually.
  await user.deleteOne();
  await removeUpload(user.avatar);

  res.json({ message: 'User deleted.' });
});
