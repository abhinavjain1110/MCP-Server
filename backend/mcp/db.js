import mongoose from 'mongoose';
import { config } from './config.js';
import { logger } from './utils/logger.js';

let isConnected = false;

export const connectDB = async () => {
  if (isConnected) {
    return mongoose.connection;
  }

  try {
    await mongoose.connect(config.db.mongoUri, {
      dbName: config.db.mongoDbName
    });
    isConnected = true;
    logger.info('✅ Connected to MongoDB');
    return mongoose.connection;
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    throw error;
  }
};

