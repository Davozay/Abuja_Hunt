const mongoose = require('mongoose');

let connected = false;

async function connectDB(uri) {
  if (!uri) {
    console.warn('[db] No MONGO_URI set — running on in-memory data');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    connected = true;
    console.log('[db] Connected to MongoDB');
    return true;
  } catch (err) {
    connected = false;
    console.warn('[db] MongoDB unavailable, using in-memory data:', err.message);
    return false;
  }
}

function isDbConnected() {
  return connected && mongoose.connection.readyState === 1;
}

module.exports = { connectDB, isDbConnected };
