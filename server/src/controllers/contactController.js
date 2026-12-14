const ContactMessage = require('../models/ContactMessage');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { pagination, pageCount } = require('../utils/query');

exports.submit = asyncHandler(async (req, res) => {
  const { name, email, subject, message, website } = req.body;

  // "website" is a hidden field real visitors never fill in. Bots do, so
  // answer as if it worked and store nothing.
  if (!website) await ContactMessage.create({ name, email, subject, message });

  res.status(201).json({ message: 'Message received.' });
});

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const [items, total] = await Promise.all([
    ContactMessage.find().sort('-createdAt').skip(skip).limit(limit),
    ContactMessage.countDocuments(),
  ]);
  res.json({ items, total, page, pages: pageCount(total, limit) });
});

exports.remove = asyncHandler(async (req, res) => {
  const message = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!message) throw new HttpError(404, 'Message not found.');
  res.json({ message: 'Deleted.' });
});
