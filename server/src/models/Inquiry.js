const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    contact: { type: String, default: '', trim: true, maxlength: 40 },
    email: { type: String, default: '', trim: true, maxlength: 120 },
    reachVia: { type: String, enum: ['email', 'whatsapp', 'both'], default: 'both' },
    type: { type: String, enum: ['tour', 'business', 'general'], default: 'general' },
    tourSlug: { type: String, default: '' },
    date: { type: String, default: '' },
    partySize: { type: Number, min: 1, max: 200 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['new', 'read', 'done'], default: 'new' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inquiry', inquirySchema);
