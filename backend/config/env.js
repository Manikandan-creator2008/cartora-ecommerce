import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../.env');

// Load repo-root .env regardless of cwd, then fall back to cwd .env without overriding.
dotenv.config({ path: rootEnvPath });
dotenv.config();

const runtimeJwtFallback = crypto.randomBytes(32).toString('hex');

function normalizeOrigin(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  console.warn('[env] JWT_SECRET is not set in production. Using an ephemeral secret; sessions will reset on restart.');
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT) || 3000,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || runtimeJwtFallback,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'cartora/products',
  },
  brevo: {
    apiKey: process.env.BREVO_API_KEY || '',
    senderEmail: process.env.BREVO_SENDER_EMAIL || '',
    senderName: process.env.BREVO_SENDER_NAME || 'Cartora',
  },
  hasMongoConfig: Boolean(process.env.MONGODB_URI),
  hasCloudinaryConfig: Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  ),
  hasBrevoConfig: Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL),
  usingEphemeralJwtSecret: !process.env.JWT_SECRET,
};
