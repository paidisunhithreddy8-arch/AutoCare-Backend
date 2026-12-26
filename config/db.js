const mongoose = require('mongoose');

let connectionPromise = null;

// Connects to MongoDB and reuses the connection on serverless warm calls
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI).then((conn) => {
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
