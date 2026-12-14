const Story = require('../models/Story');
const Tool = require('../models/Tool');
const asyncHandler = require('../utils/asyncHandler');
const HttpError = require('../utils/httpError');
const { asString, containsRegex, pagination, pageCount } = require('../utils/query');
const { isImage, removeUpload } = require('../middleware/upload');

const populateStory = (query) =>
  query.populate('createdBy', 'name avatar').populate('relatedTool', 'name').populate('comments.createdBy', 'name avatar');

// Validate only what a request changed, so records created under older,
// looser rules can still be edited, commented on and moderated.
const SAVE_CHANGES_ONLY = { validateModifiedOnly: true };

const canManage = (story, user) => user.role === 'admin' || story.createdBy?.toString() === user.id;

/** A story may only reference a tool that is publicly listed. */
async function resolveRelatedTool(id) {
  if (!id) return undefined;
  const tool = await Tool.exists({ _id: id, status: 'approved' });
  if (!tool) throw new HttpError(400, 'The selected tool is not available.');
  return id;
}

exports.list = asyncHandler(async (req, res) => {
  const q = asString(req.query.q, 100);
  const filter = q ? { $or: [{ title: containsRegex(q) }, { content: containsRegex(q) }] } : {};

  const { page, limit, skip } = pagination(req.query, { defaultLimit: 9, maxLimit: 50 });
  const [stories, total] = await Promise.all([
    Story.find(filter)
      .populate('createdBy', 'name avatar')
      .populate('relatedTool', 'name')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .lean(),
    Story.countDocuments(filter),
  ]);

  // Lists only need the number of comments, not every comment.
  const items = stories.map(({ comments = [], ...story }) => ({ ...story, commentCount: comments.length }));
  res.json({ items, total, page, pages: pageCount(total, limit) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const story = await populateStory(Story.findById(req.params.id));
  if (!story) throw new HttpError(404, 'Story not found.');
  res.json(story);
});

exports.create = asyncHandler(async (req, res) => {
  const { title, content } = req.body;
  const relatedTool = await resolveRelatedTool(req.body.relatedTool);

  const story = await Story.create({
    title,
    content,
    relatedTool,
    mediaUrl: req.file ? `/uploads/${req.file.filename}` : '',
    mediaType: req.file ? (isImage(req.file.mimetype) ? 'image' : 'video') : 'none',
    createdBy: req.user.id,
  });
  res.status(201).json(story);
});

exports.update = asyncHandler(async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) throw new HttpError(404, 'Story not found.');
  if (!canManage(story, req.user)) throw new HttpError(403, 'You can only edit your own stories.');

  for (const key of ['title', 'content']) if (req.body[key] !== undefined) story[key] = req.body[key];
  if (req.body.relatedTool !== undefined) story.relatedTool = await resolveRelatedTool(req.body.relatedTool);

  const previousMedia = story.mediaUrl;
  if (req.file) {
    story.mediaUrl = `/uploads/${req.file.filename}`;
    story.mediaType = isImage(req.file.mimetype) ? 'image' : 'video';
  }

  await story.save(SAVE_CHANGES_ONLY);
  if (req.file) await removeUpload(previousMedia);
  res.json(story);
});

exports.remove = asyncHandler(async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) throw new HttpError(404, 'Story not found.');
  if (!canManage(story, req.user)) throw new HttpError(403, 'You can only delete your own stories.');

  await story.deleteOne();
  await removeUpload(story.mediaUrl);
  res.json({ message: 'Deleted.' });
});

exports.addComment = asyncHandler(async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) throw new HttpError(404, 'Story not found.');

  story.comments.push({ text: req.body.text, createdBy: req.user.id });
  await story.save(SAVE_CHANGES_ONLY);

  res.status(201).json(await populateStory(Story.findById(story._id)));
});

/** Comment authors can remove their own comment; admins can remove any. */
exports.removeComment = asyncHandler(async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) throw new HttpError(404, 'Story not found.');

  const comment = story.comments.id(req.params.commentId);
  if (!comment) throw new HttpError(404, 'Comment not found.');

  const isAuthor = comment.createdBy?.toString() === req.user.id;
  if (!isAuthor && req.user.role !== 'admin') throw new HttpError(403, 'You can only delete your own comments.');

  comment.deleteOne();
  await story.save(SAVE_CHANGES_ONLY);

  res.json(await populateStory(Story.findById(story._id)));
});

exports.myStories = asyncHandler(async (req, res) => {
  const items = await Story.find({ createdBy: req.user.id }).select('-comments').populate('relatedTool', 'name').sort('-createdAt');
  res.json(items);
});
