const mongoose = require('mongoose');

let hasLoggedMissingUri = false;

async function connectToMongo() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    if (!hasLoggedMissingUri) {
      console.warn('MONGODB_URI is not configured. Upload analysis will run without MongoDB persistence.');
      hasLoggedMissingUri = true;
    }

    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (mongoose.connection.readyState === 2) {
    return true;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('Connected to MongoDB.');
    return true;
  } catch (error) {
    console.warn(`MongoDB connection failed: ${error.message}`);
    return false;
  }
}

module.exports = {
  connectToMongo,
  mongoose
};
