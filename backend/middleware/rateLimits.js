import rateLimit from 'express-rate-limit';

function buildLimiter({ windowMs, max, message, keyGenerator }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
        code: 'RATE_LIMITED',
      });
    },
  });
}

// Initial approved planning defaults (Final Decision 07 — in-memory single-instance limiter).
export const generalLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many requests. Please slow down and try again shortly.',
});

export const loginLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
});

export const signupLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many signup requests. Please try again later.',
});

export const forgotPasswordLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many recovery requests. Please wait 15 minutes and try again.',
});

export const otpVerifyLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many verification attempts. Please try again later.',
});

export const orderActionLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many order actions. Please wait a moment and try again.',
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
});
