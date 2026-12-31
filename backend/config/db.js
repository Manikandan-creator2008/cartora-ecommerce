import mongoose from 'mongoose';
import { env } from './env.js';

let connected = false;

export async function connectDatabase() {
  if (!env.mongodbUri) {
    connected = false;
    console.log('[db] MONGODB_URI not configured. Running public read-only static preview fallback.');
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    connected = true;
    console.log('[db] Connected to MongoDB Atlas.');
    return true;
  } catch (err) {
    connected = false;
    console.error('[db] MongoDB connection failed:', err.message);
    return false;
  }
}

export function isDbConnected() {
  return connected && mongoose.connection.readyState === 1;
}

mongoose.connection.on('disconnected', () => {
  connected = false;
});

mongoose.connection.on('connected', () => {
  connected = true;
});
