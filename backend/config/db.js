import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.log('[db] MONGODB_URI not configured. Running public read-only static preview fallback.');
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log('[db] Connected to MongoDB Atlas.');
    return true;
  } catch (err) {
    console.error('[db] MongoDB connection failed:', err.message);
    return false;
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

mongoose.connection.on('reconnected', () => {
  console.log('[db] Reconnected to MongoDB Atlas.');
});

mongoose.connection.on('disconnected', () => {
  console.warn('[db] Disconnected from MongoDB Atlas.');
});
