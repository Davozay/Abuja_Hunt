const mongoose = require('mongoose');

const tourSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    duration: { type: String, default: '' },
    groupSize: { type: String, default: '' },
    price: { type: String, default: '' },
    includes: { type: [String], default: [] },
    stops: { type: [String], default: [] },
    image: { type: String, default: '' },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Tour', tourSchema);
