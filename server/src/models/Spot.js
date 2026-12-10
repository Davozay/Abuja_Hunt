const mongoose = require('mongoose');

const spotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    category: { type: String, required: true, index: true },
    area: { type: String, required: true },
    address: { type: String, default: '' },
    description: { type: String, required: true },
    verdict: { type: String, default: '' },
    rating: { type: Number, min: 0, max: 10, required: true },
    priceNote: { type: String, default: '' },
    priceLevel: { type: Number, min: 1, max: 4, default: 2 },
    tags: { type: [String], default: [] },
    image: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    status: { type: String, default: 'published' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Spot', spotSchema);
