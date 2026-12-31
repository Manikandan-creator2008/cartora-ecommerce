import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { sendError } from '../utils/apiResponse.js';

export const AUTH_COOKIE_NAME = 'cartora_session';
export const CSRF_COOKIE_NAME = 'cartora_csrf';

export function isRequestSecure(req) {
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https' || env.isProduction);
}

export function setAuthCookie(res, req, token) {
  const secure = isRequestSecure(req);
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  // Browser-session cookie ONLY: intentionally NO Max-Age or Expires.
  res.append('Set-Cookie', parts.join('; '));
}

export function clearAuthCookie(res, req) {
  const secure = isRequestSecure(req);
  const parts = [
    `${AUTH_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export function ensureCsrfCookie(req, res) {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  if (existing && typeof existing === 'string' && existing.length >= 32) {
    return existing;
  }
  const token = crypto.randomBytes(24).toString('hex');
  const secure = isRequestSecure(req);
  const parts = [
    `${CSRF_COOKIE_NAME}=${token}`,
    'Path=/',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
  return token;
}

export function signSessionToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion || 0,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyCsrf(req, res, next) {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];
  const requestedWith = req.headers['x-requested-with'];

  // Verify origin matches host or configured CLIENT_ORIGIN when Origin header is present.
  const origin = req.headers.origin;
  if (origin) {
    const normalizedOrigin = origin.trim().replace(/\/+$/, '');
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    let allowed = env.clientOrigins.includes(normalizedOrigin);
    if (!allowed && host) {
      try {
        const parsedOrigin = new URL(normalizedOrigin);
        allowed = parsedOrigin.host === host;
      } catch {
        allowed = false;
      }
    }
    if (!allowed) {
      return sendError(res, {
        statusCode: 403,
        message: 'Cross-origin request denied.',
        code: 'CSRF_ORIGIN_MISMATCH',
      });
    }
  }

  // If an auth session cookie is present, enforce double-submit CSRF token when issued.
  if (req.cookies?.[AUTH_COOKIE_NAME]) {
    const validDoubleSubmit =
      cookieToken &&
      headerToken &&
      typeof headerToken === 'string' &&
      cookieToken.length === headerToken.length &&
      crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken));

    if (cookieToken ? !validDoubleSubmit : requestedWith !== 'CartoraSPA') {
      return sendError(res, {
        statusCode: 403,
        message: 'Invalid security token. Please refresh and try again.',
        code: 'CSRF_INVALID',
      });
    }
  }

  return next();
}

export async function requireAuth(req, res, next) {
  if (!isDbConnected()) {
    return sendError(res, {
      statusCode: 503,
      message: 'Database is not configured yet. Set MONGODB_URI to enable live accounts.',
      code: 'DB_UNAVAILABLE',
    });
  }

  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    return sendError(res, {
      statusCode: 401,
      message: 'Please sign in to continue.',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (!user || user.status !== 'Active') {
      clearAuthCookie(res, req);
      return sendError(res, {
        statusCode: 401,
        message: 'Your session has expired. Please sign in again.',
        code: 'AUTH_INVALID',
      });
    }

    if ((user.tokenVersion || 0) !== (decoded.tv || 0)) {
      clearAuthCookie(res, req);
      return sendError(res, {
        statusCode: 401,
        message: 'Your session has been invalidated. Please sign in again.',
        code: 'SESSION_INVALIDATED',
      });
    }

    req.user = user;
    return next();
  } catch {
    clearAuthCookie(res, req);
    return sendError(res, {
      statusCode: 401,
      message: 'Your session has expired. Please sign in again.',
      code: 'AUTH_EXPIRED',
    });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, {
        statusCode: 401,
        message: 'Please sign in to continue.',
        code: 'AUTH_REQUIRED',
      });
    }
    if (!roles.includes(req.user.role)) {
      return sendError(res, {
        statusCode: 403,
        message: 'You do not have permission to perform this action.',
        code: 'FORBIDDEN',
      });
    }
    return next();
  };
}
