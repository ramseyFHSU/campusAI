const Tool = require('../models/Tool');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { asString, containsRegex, exactRegex, pagination, pageCount } = require('../utils/query');
const { removeUpload } = require('../middleware/upload');

const MAX_LIST_ITEMS = 20;

/** Accepts an array, a JSON array string, or "a, b, c"; returns clean unique strings. */
const normalizeArray = (value) => {
  let items = [];
  if (Array.isArray(value)) {
    items = value;
  } else if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      items = Array.isArray(parsed) ? parsed : value.split(',');
    } catch (_err) {
      items = value.split(',');
    }
  }
  const cleaned = items.filter((x) => typeof x === 'string' || typeof x === 'number').map((x) => String(x).trim()).filter(Boolean);
  return [...new Set(cleaned)].slice(0, MAX_LIST_ITEMS);
};

const TEXT_FIELDS = ['name', 'description', 'purpose', 'url', 'category'];
const LIST_FIELDS = ['capabilities', 'mainUsers', 'tags'];

/**
 * Copy only the fields the request actually sent. A partial update must never
 * blank out the fields it did not mention.
 */
function pickToolFields(body) {
  const data = {};
  for (const key of TEXT_FIELDS) if (body[key] !== undefined) data[key] = body[key];
  for (const key of LIST_FIELDS) if (body[key] !== undefined) data[key] = normalizeArray(body[key]);
  if (data.category !== undefined && !data.category) data.category = 'general';
  return data;
}

const isOwner = (tool, user) => tool.submittedBy?.toString() === user.id;

exports.listPublic = asyncHandler(async (req, res) => {
  const q = asString(req.query.q, 100);
  const category = asString(req.query.category, 40);
  const audience = asString(req.query.audience, 40);

  const filter = { status: 'approved' };
  if (category) filter.category = exactRegex(category);
  if (audience) filter.mainUsers = audience;
  if (q) {
    const match = containsRegex(q);
    filter.$or = [{ name: match }, { description: match }, { purpose: match }, { tags: match }, { category: match }];
  }

  const { page, limit, skip } = pagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const [items, total] = await Promise.all([
    Tool.find(filter).select('-adminNotes').populate('submittedBy', 'name').sort('-createdAt').skip(skip).limit(limit),
    Tool.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: pageCount(total, limit) });
});

/** Categories that currently have at least one approved tool, for the filter menu. */
exports.categories = asyncHandler(async (_req, res) => {
  const values = await Tool.distinct('category', { status: 'approved' });
  const unique = [...new Set(values.filter(Boolean).map((value) => value.toLowerCase()))].sort();
  res.json(unique);
});

exports.getOne = asyncHandler(async (req, res) => {
  const tool = await Tool.findById(req.params.id).populate('submittedBy', 'name');
  if (!tool) throw new HttpError(404, 'Tool not found.');

  const ownerId = tool.submittedBy?._id?.toString();
  const isAdmin = req.user?.role === 'admin';
  const owns = Boolean(req.user) && ownerId === req.user.id;

  // Unapproved tools are invisible to everyone but their submitter and admins.
  if (tool.status !== 'approved' && !isAdmin && !owns) throw new HttpError(404, 'Tool not found.');

  const data = tool.toObject();
  if (!isAdmin && !owns) delete data.adminNotes; // review notes are not public
  res.json(data);
});

exports.create = asyncHandler(async (req, res) => {
  const data = pickToolFields(req.body);
  if (req.file) data.logo = `/uploads/${req.file.filename}`;
  // Status always starts as pending, whatever the client sent.
  const tool = await Tool.create({ ...data, submittedBy: req.user.id, status: 'pending' });
  res.status(201).json(tool);
});

exports.update = asyncHandler(async (req, res) => {
  const tool = await Tool.findById(req.params.id);
  if (!tool) throw new HttpError(404, 'Tool not found.');

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && !(isOwner(tool, req.user) && tool.status === 'pending')) {
    throw new HttpError(403, 'Only pending submissions can be edited by their submitter.');
  }

  Object.assign(tool, pickToolFields(req.body));

  const previousLogo = tool.logo;
  if (req.file) tool.logo = `/uploads/${req.file.filename}`;

  if (isAdmin) {
    if (req.body.status !== undefined) tool.status = req.body.status;
    if (req.body.adminNotes !== undefined) tool.adminNotes = req.body.adminNotes;
  }

  // Validate only what changed so older records stay editable.
  await tool.save({ validateModifiedOnly: true });
  if (req.file) await removeUpload(previousLogo);
  res.json(tool);
});

exports.remove = asyncHandler(async (req, res) => {
  const tool = await Tool.findById(req.params.id);
  if (!tool) throw new HttpError(404, 'Tool not found.');

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && !(isOwner(tool, req.user) && tool.status === 'pending')) {
    throw new HttpError(403, 'Only pending submissions can be withdrawn by their submitter.');
  }

  await tool.deleteOne();
  await removeUpload(tool.logo);
  res.json({ message: 'Deleted.' });
});

exports.myTools = asyncHandler(async (req, res) => {
  const items = await Tool.find({ submittedBy: req.user.id }).sort('-createdAt');
  res.json(items);
});

exports.listAll = asyncHandler(async (req, res) => {
  const status = asString(req.query.status, 20);
  const filter = ['pending', 'approved', 'rejected'].includes(status) ? { status } : {};
  const items = await Tool.find(filter).populate('submittedBy', 'name email').sort('-createdAt');
  res.json(items);
});

exports.setStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes } = req.body;
  const update = { status };
  // Notes are replaced only when the reviewer sent some; approving does not wipe them.
  if (adminNotes !== undefined) update.adminNotes = adminNotes;

  const tool = await Tool.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
  if (!tool) throw new HttpError(404, 'Tool not found.');
  res.json(tool);
});
