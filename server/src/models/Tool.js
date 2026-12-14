const mongoose = require('mongoose');

const AUDIENCES = ['student', 'faculty', 'researcher', 'developer', 'designer', 'content-creator', 'staff'];

const toolSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Tool name is required.'], trim: true, maxlength: 100 },
    description: { type: String, required: [true, 'Description is required.'], trim: true, maxlength: 1000 },
    purpose: { type: String, required: [true, 'Purpose is required.'], trim: true, maxlength: 1000 },
    capabilities: [{ type: String, trim: true, maxlength: 80 }],
    url: {
      type: String,
      required: [true, 'A link to the tool is required.'],
      trim: true,
      maxlength: 500,
      // Rendered as a link, so it must never be a javascript: or data: URL.
      match: [/^https?:\/\//i, 'The tool link must start with http:// or https://.'],
    },
    mainUsers: [{ type: String, enum: { values: AUDIENCES, message: '"{VALUE}" is not a supported audience.' } }],
    category: { type: String, default: 'general', index: true, trim: true, lowercase: true, maxlength: 40 },
    tags: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
    logo: { type: String, default: '', maxlength: 500 },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    adminNotes: { type: String, default: '', trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

toolSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Tool', toolSchema);
module.exports.AUDIENCES = AUDIENCES;
