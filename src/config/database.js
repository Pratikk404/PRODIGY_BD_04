const mongoose = require('mongoose');

const connectDB = async () => {
  if (process.env.USE_IN_MEMORY === 'true') {
    console.log('📦 Running with in-memory storage');
    return null;
  }
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: 10, minPoolSize: 2, serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB error: ${error.message}`);
    process.env.USE_IN_MEMORY = 'true';
    return null;
  }
};

module.exports = { connectDB };
