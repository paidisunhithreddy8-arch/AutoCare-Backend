const mongoose = require('mongoose');

// Connects to MongoDB Atlas once and skips reconnecting if already connected
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
}

module.exports = connectDB;
