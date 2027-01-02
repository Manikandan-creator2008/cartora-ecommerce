import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { uploadImageBuffer, deleteAssetSafely } from '../config/cloudinary.js';
import { sendPasswordResetOtpEmail } from '../utils/brevo.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import {
  EMAIL_REGEX,
  OTP_REGEX,
  cleanString,
  normalizeEmail,
  isValidPassword,
  hasNoSqlOperators,
  validateImageMagicBytes,
} from '../utils/validators.js';
import {
  clearAuthCookie,
  ensureCsrfCookie,
  requireAuth,
  setAuthCookie,
  signSessionToken,
} from '../middleware/auth.js';
import {
  forgotPasswordLimiter,
  loginLimiter,
  otpVerifyLimiter,
  signupLimiter,
} from '../middleware/rateLimits.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      const err = new Error('Choose a supported image file (JPEG, PNG, or WebP).');
      err.statusCode = 400;
      err.code = 'UNSUPPORTED_IMAGE';
      return cb(err);
    }
    return cb(null, true);
  },
});

function hashToken(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function requireDb(_req, res, next) {
  if (!isDbConnected()) {
    return sendError(res, {
      statusCode: 503,
      message: 'Database is not configured yet. Add MONGODB_URI to enable live accounts.',
      code: 'DB_UNAVAILABLE',
    });
  }
  return next();
}

router.get('/csrf', (req, res) => {
  const csrfToken = ensureCsrfCookie(req, res);
  return sendSuccess(res, { message: 'Security token issued.', data: { csrfToken } });
});

async function handleRegister(req, res, assignedRole) {
  if (hasNoSqlOperators(req.body)) {
    return sendError(res, { statusCode: 400, message: 'Invalid request payload.', code: 'INVALID_INPUT' });
  }
  const name = cleanString(req.body?.name, 80);
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

  const details = [];
  if (!name || name.length < 2) details.push({ field: 'name', message: 'Enter your full name.' });
  if (!EMAIL_REGEX.test(email)) details.push({ field: 'email', message: 'Enter a valid email address.' });
  if (!isValidPassword(password)) details.push({ field: 'password', message: 'Password must be 8–72 characters long.' });
  if (password !== confirmPassword) details.push({ field: 'confirmPassword', message: 'Passwords do not match.' });

  if (details.length > 0) {
    return sendError(res, { statusCode: 400, message: details[0].message, code: 'VALIDATION_ERROR', details });
  }

  if (req.file && !validateImageMagicBytes(req.file.buffer, req.file.mimetype)) {
    return sendError(res, { statusCode: 400, message: 'Invalid or unsupported image file.', code: 'INVALID_IMAGE' });
  }

  const existing = await User.findOne({ email }).select('_id');
  if (existing) {
    return sendError(res, {
      statusCode: 409,
      message: 'An account with this email already exists.',
      code: 'EMAIL_EXISTS',
    });
  }

  let avatar = { url: '', publicId: '' };
  if (req.file) {
    avatar = await uploadImageBuffer(req.file.buffer, 'cartora/avatars');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = await User.create({
      name,
      email,
      passwordHash,
      role: assignedRole,
      status: 'Active',
      avatar,
    });
  } catch (createErr) {
    if (avatar.publicId) {
      deleteAssetSafely(avatar.publicId);
    }
    throw createErr;
  }

  // Never auto-authenticate after signup (Final Decision 03).
  return sendSuccess(res, {
    statusCode: 201,
    message:
      assignedRole === 'Admin'
        ? 'Admin account created successfully. Please sign in to continue.'
        : 'Account created successfully. Please sign in to continue.',
    data: {
      user: user.toSafeObject(),
      redirectTo: assignedRole === 'Admin' ? '/admin/login' : '/login',
    },
  });
}

router.post('/register/customer', signupLimiter, requireDb, upload.single('profilePhoto'), (req, res, next) =>
  handleRegister(req, res, 'Customer').catch(next)
);

// Public Admin registration enabled for internship project evaluation (backend RBAC still mandatory).
router.post('/register/admin', signupLimiter, requireDb, upload.single('profilePhoto'), (req, res, next) =>
  handleRegister(req, res, 'Admin').catch(next)
);

router.post('/login', loginLimiter, requireDb, async (req, res, next) => {
  try {
    if (hasNoSqlOperators(req.body)) {
      return sendError(res, { statusCode: 400, message: 'Invalid request payload.', code: 'INVALID_INPUT' });
    }
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expectedRole = req.body?.expectedRole === 'Admin' || req.body?.expectedRole === 'Customer'
      ? req.body.expectedRole
      : null;

    if (!EMAIL_REGEX.test(email) || !password) {
      return sendError(res, { statusCode: 400, message: 'Enter a valid email and password.', code: 'VALIDATION_ERROR' });
    }

    const user = await User.findOne({ email });
    const genericMsg = 'Invalid email or password.';
    if (!user || user.status !== 'Active') {
      return sendError(res, { statusCode: 401, message: genericMsg, code: 'INVALID_CREDENTIALS' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return sendError(res, { statusCode: 401, message: genericMsg, code: 'INVALID_CREDENTIALS' });
    }

    if (expectedRole && user.role !== expectedRole) {
      return sendError(res, {
        statusCode: 403,
        message: `Please use the ${user.role} login page for this account.`,
        code: 'ROLE_MISMATCH',
      });
    }

    const token = signSessionToken(user);
    setAuthCookie(res, req, token);
    const csrfToken = ensureCsrfCookie(req, res);

    return sendSuccess(res, {
      message: 'Signed in successfully.',
      data: { user: user.toSafeObject(), csrfToken },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res, req);
  return sendSuccess(res, { message: 'Signed out successfully.', data: null });
});

router.get('/me', requireAuth, (req, res) => {
  const csrfToken = ensureCsrfCookie(req, res);
  return sendSuccess(res, {
    message: 'Session active.',
    data: { user: req.user.toSafeObject(), csrfToken },
  });
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const name = cleanString(req.body?.name, 80);
    if (!name || name.length < 2) {
      return sendError(res, { statusCode: 400, message: 'Enter a valid name (at least 2 characters).', code: 'VALIDATION_ERROR' });
    }
    req.user.name = name;
    await req.user.save();
    return sendSuccess(res, { message: 'Profile updated.', data: { user: req.user.toSafeObject() } });
  } catch (err) {
    return next(err);
  }
});

router.post('/me/avatar', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, { statusCode: 400, message: 'Please choose an image file.', code: 'IMAGE_REQUIRED' });
    }
    if (!validateImageMagicBytes(req.file.buffer, req.file.mimetype)) {
      return sendError(res, { statusCode: 400, message: 'Invalid or unsupported image file.', code: 'INVALID_IMAGE' });
    }
    const previousPublicId = req.user.avatar?.publicId || '';
    const uploaded = await uploadImageBuffer(req.file.buffer, 'cartora/avatars');
    req.user.avatar = uploaded;
    await req.user.save();
    if (previousPublicId && previousPublicId !== uploaded.publicId) {
      deleteAssetSafely(previousPublicId);
    }
    return sendSuccess(res, { message: 'Profile photo updated.', data: { user: req.user.toSafeObject() } });
  } catch (err) {
    return next(err);
  }
});

router.delete('/me/avatar', requireAuth, async (req, res, next) => {
  try {
    const previousPublicId = req.user.avatar?.publicId || '';
    req.user.avatar = { url: '', publicId: '' };
    await req.user.save();
    if (previousPublicId) {
      deleteAssetSafely(previousPublicId);
    }
    return sendSuccess(res, { message: 'Profile photo removed.', data: { user: req.user.toSafeObject() } });
  } catch (err) {
    return next(err);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!currentPassword) {
      return sendError(res, { statusCode: 400, message: 'Enter your current password.', code: 'VALIDATION_ERROR' });
    }
    if (!isValidPassword(newPassword)) {
      return sendError(res, { statusCode: 400, message: 'New password must be 8–72 characters long.', code: 'VALIDATION_ERROR' });
    }
    if (newPassword !== confirmPassword) {
      return sendError(res, { statusCode: 400, message: 'Passwords do not match.', code: 'VALIDATION_ERROR' });
    }

    const match = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!match) {
      return sendError(res, { statusCode: 400, message: 'Current password is incorrect.', code: 'INVALID_CURRENT_PASSWORD' });
    }

    req.user.passwordHash = await bcrypt.hash(newPassword, 10);
    req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
    await req.user.save();
    clearAuthCookie(res, req);

    return sendSuccess(res, {
      message: 'Password updated. Please sign in again with your new password.',
      data: { requiresRelogin: true },
    });
  } catch (err) {
    return next(err);
  }
});

// Forgot-Password OTP (6 digits, 10-min expiry, 60s resend cooldown, max 5 attempts)
router.post('/forgot-password', forgotPasswordLimiter, requireDb, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!EMAIL_REGEX.test(email)) {
      return sendError(res, { statusCode: 400, message: 'Enter a valid email address.', code: 'VALIDATION_ERROR' });
    }

    const genericMessage = 'If an account exists for this email, a 6-digit verification code will be sent.';
    const user = await User.findOne({ email, status: 'Active' });
    if (!user) {
      return sendSuccess(res, { message: genericMessage, data: { resendCooldownSeconds: 60 } });
    }

    const now = Date.now();
    const lastSent = user.otp?.lastSentAt ? user.otp.lastSentAt.getTime() : 0;
    if (lastSent && now - lastSent < 60 * 1000) {
      const waitSec = Math.ceil((60 * 1000 - (now - lastSent)) / 1000);
      return sendError(res, {
        statusCode: 429,
        message: `Please wait ${waitSec} seconds before requesting a new code.`,
        code: 'OTP_COOLDOWN',
      });
    }

    const otpCode = generateSixDigitOtp();
    user.otp = {
      hash: hashToken(`${email}:${otpCode}`),
      expiresAt: new Date(now + 10 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(now),
      verifiedUntil: null,
      resetTokenHash: null,
      consumed: false,
    };
    await user.save();

    const mailResult = await sendPasswordResetOtpEmail({
      toEmail: user.email,
      toName: user.name,
      otpCode,
    });

    if (!mailResult.sent) {
      return sendError(res, {
        statusCode: 503,
        message:
          mailResult.reason === 'NOT_CONFIGURED'
            ? 'Password-reset email service (Brevo) is not configured yet.'
            : 'Unable to send recovery email right now. Please try again shortly.',
        code: 'EMAIL_SERVICE_UNAVAILABLE',
      });
    }

    return sendSuccess(res, {
      message: genericMessage,
      data: { resendCooldownSeconds: 60 },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify-otp', otpVerifyLimiter, requireDb, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otpCode = cleanString(req.body?.otp, 10);
    if (!EMAIL_REGEX.test(email) || !OTP_REGEX.test(otpCode)) {
      return sendError(res, { statusCode: 400, message: 'Enter a valid email and 6-digit code.', code: 'VALIDATION_ERROR' });
    }

    const user = await User.findOne({ email, status: 'Active' });
    const invalidMsg = 'The verification code is invalid or expired.';
    if (!user || !user.otp?.hash || user.otp.consumed) {
      return sendError(res, { statusCode: 400, message: invalidMsg, code: 'OTP_INVALID' });
    }

    if (!user.otp.expiresAt || user.otp.expiresAt.getTime() < Date.now()) {
      return sendError(res, { statusCode: 400, message: invalidMsg, code: 'OTP_EXPIRED' });
    }

    if ((user.otp.attempts || 0) >= 5) {
      return sendError(res, {
        statusCode: 429,
        message: 'Too many attempts. Please request a new verification code.',
        code: 'OTP_MAX_ATTEMPTS',
      });
    }

    const candidateHash = hashToken(`${email}:${otpCode}`);
    const isMatch =
      candidateHash.length === user.otp.hash.length &&
      crypto.timingSafeEqual(Buffer.from(candidateHash), Buffer.from(user.otp.hash));

    if (!isMatch) {
      user.otp.attempts = (user.otp.attempts || 0) + 1;
      await user.save();
      const remaining = Math.max(0, 5 - user.otp.attempts);
      return sendError(res, {
        statusCode: 400,
        message:
          remaining === 0
            ? 'Too many attempts. Please request a new verification code.'
            : invalidMsg,
        code: remaining === 0 ? 'OTP_MAX_ATTEMPTS' : 'OTP_INVALID',
      });
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    user.otp.resetTokenHash = hashToken(resetToken);
    user.otp.verifiedUntil = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    return sendSuccess(res, {
      message: 'Verification code confirmed. You may now set a new password.',
      data: { resetToken },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', otpVerifyLimiter, requireDb, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const resetToken = cleanString(req.body?.resetToken, 128);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!EMAIL_REGEX.test(email) || !resetToken) {
      return sendError(res, {
        statusCode: 400,
        message: 'Your recovery session has expired. Please start again.',
        code: 'RECOVERY_EXPIRED',
      });
    }
    if (!isValidPassword(newPassword)) {
      return sendError(res, { statusCode: 400, message: 'Password must be 8–72 characters long.', code: 'VALIDATION_ERROR' });
    }
    if (newPassword !== confirmPassword) {
      return sendError(res, { statusCode: 400, message: 'Passwords do not match.', code: 'VALIDATION_ERROR' });
    }

    const user = await User.findOne({ email, status: 'Active' });
    if (
      !user ||
      user.otp?.consumed ||
      !user.otp?.resetTokenHash ||
      !user.otp?.verifiedUntil ||
      user.otp.verifiedUntil.getTime() < Date.now()
    ) {
      return sendError(res, {
        statusCode: 400,
        message: 'Your recovery session has expired. Please start again.',
        code: 'RECOVERY_EXPIRED',
      });
    }

    const incomingHash = hashToken(resetToken);
    const matches =
      incomingHash.length === user.otp.resetTokenHash.length &&
      crypto.timingSafeEqual(Buffer.from(incomingHash), Buffer.from(user.otp.resetTokenHash));
    if (!matches) {
      return sendError(res, {
        statusCode: 400,
        message: 'Your recovery session has expired. Please start again.',
        code: 'RECOVERY_INVALID',
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1; // Invalidates all existing sessions!
    user.otp = {
      hash: null,
      expiresAt: null,
      attempts: 0,
      lastSentAt: user.otp.lastSentAt || null,
      verifiedUntil: null,
      resetTokenHash: null,
      consumed: true,
    };
    await user.save();
    clearAuthCookie(res, req);

    return sendSuccess(res, {
      message: 'Your password has been updated. Please sign in with your new password.',
      data: { requiresRelogin: true, redirectTo: user.role === 'Admin' ? '/admin/login' : '/login' },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
