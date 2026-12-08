const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas using MONGO_URI from environment variables.
 * Targets the `medslot` database.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error('MongoDB connection error: MONGO_URI is not defined in server/.env');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      dbName: 'medslot',
    });
    console.log(`MongoDB Atlas connected: ${conn.connection.host} (db: ${conn.connection.name})`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

