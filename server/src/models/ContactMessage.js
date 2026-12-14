const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: 80 },
    email: { type: String, required: [true, 'Email is required.'], lowercase: true, trim: true, maxlength: 254 },
    subject: { type: String, default: '', trim: true, maxlength: 150 },
    message: { type: String, required: [true, 'Message is required.'], trim: true, maxlength: 5000 },
  },
  { timestamps: true }
);

contactSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ContactMessage', contactSchema);
