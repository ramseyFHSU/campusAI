const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  text: { type: String, required: [true, 'Comment text is required.'], trim: true, maxlength: 1000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

const storySchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required.'], trim: true, minlength: 3, maxlength: 150 },
    content: { type: String, required: [true, 'Story content is required.'], trim: true, minlength: 20, maxlength: 10000 },
    mediaUrl: { type: String, default: '' },
    mediaType: { type: String, enum: ['none', 'image', 'video'], default: 'none' },
    relatedTool: { type: mongoose.Schema.Types.ObjectId, ref: 'Tool' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    comments: [commentSchema],
  },
  { timestamps: true }
);

storySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Story', storySchema);
