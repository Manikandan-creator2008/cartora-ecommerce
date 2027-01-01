import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { connectDatabase, isDbConnected } from './config/db.js';
import { verifyCsrf } from './middleware/auth.js';
import { generalLimiter } from './middleware/rateLimits.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sendSuccess, sendError } from './utils/apiResponse.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import addressRoutes from './routes/addressRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const frontendDir = path.resolve(rootDir, 'frontend');
const frontendDistDir = path.resolve(frontendDir, 'dist');

const app = express();

// Trust reverse proxy headers (Render / AI Studio HTTPS proxy) for secure cookies and rate limiting.
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false, // Allows Vite dev modules & embedded iframe preview smoothly.
    crossOriginEmbedderPolicy: false,
    frameguard: false, // Allows preview inside AI Studio iframe.
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      if (env.clientOrigins.includes(normalizedOrigin)) return callback(null, true);
      try {
        const parsed = new URL(normalizedOrigin);
        if (parsed.hostname.endsWith('.run.app') || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
          return callback(null, true);
        }
      } catch {
        // reject below
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Requested-With', 'Idempotency-Key'],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Health check endpoint (Render & monitoring).
app.get('/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, {
    message: 'Cartora backend is healthy.',
    data: {
      status: 'ok',
      database: isDbConnected() ? 'connected' : 'static-preview',
      cloudinaryConfigured: env.hasCloudinaryConfig,
      brevoConfigured: env.hasBrevoConfig,
      environment: env.nodeEnv,
    },
  });
});

// Versioned REST API (/api/v1)
app.use('/api/v1', generalLimiter, verifyCsrf);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/addresses', addressRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use('/api/v1/*', (_req, res) => {
  return sendError(res, { statusCode: 404, message: 'API endpoint not found.', code: 'API_NOT_FOUND' });
});

// Serve generated root-level /src/assets/images safely across dev & production.
const sharedAssetsDir = path.resolve(rootDir, 'src/assets');
if (fs.existsSync(sharedAssetsDir)) {
  app.use('/src/assets', express.static(sharedAssetsDir));
}

async function mountFrontend() {
  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(frontendDir, 'vite.config.js'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(frontendDistDir, 'index.html'));
    });
  }
}

async function start() {
  await connectDatabase();
  await mountFrontend();
  app.use(errorHandler);

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[cartora] Server running on port ${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('[cartora] Failed to start server:', err.message);
  process.exit(1);
});
