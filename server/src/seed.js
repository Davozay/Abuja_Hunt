require('dotenv').config();
const mongoose = require('mongoose');
const seedSpots = require('../data/seedSpots');
const seedTours = require('../data/seedTours');
const Spot = require('./models/Spot');
const Tour = require('./models/Tour');

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI is not set. Copy .env.example to .env first.');
    process.exit(1);
  }
  await mongoose.connect(uri);
  await Spot.deleteMany({});
  await Tour.deleteMany({});
  await Spot.insertMany(seedSpots);
  await Tour.insertMany(seedTours);
  console.log(`Seeded ${seedSpots.length} spots and ${seedTours.length} tours.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
