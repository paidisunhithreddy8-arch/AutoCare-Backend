const mongoose = require('mongoose');

let connectionPromise = null;

// Connects to MongoDB and reuses the connection on serverless warm calls
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!connectionPromise) {
    // Extract a clean MongoDB URI even if extra text or quotes were pasted
    const rawUri = (process.env.MONGO_URI || '').trim();
    const match = rawUri.match(/mongodb(?:\+srv)?:\/\/[^\s"']+/);
    const mongoUri = match ? match[0] : rawUri;

    connectionPromise = mongoose.connect(mongoUri).then((conn) => {
      console.log('MongoDB connected');
      return conn;
    });
  }
  try {
    await connectionPromise;
  } catch (err) {
    connectionPromise = null;
    throw err;
  }
}

module.exports = connectDB;
