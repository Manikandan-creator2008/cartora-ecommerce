export const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const IN_MOBILE_REGEX = /^[6-9]\d{9}$/;
export const IN_PIN_REGEX = /^[1-9]\d{5}$/;
export const OTP_REGEX = /^\d{6}$/;

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function hasNoSqlOperators(value) {
  if (Array.isArray(value)) return value.some(hasNoSqlOperators);
  if (!isPlainObject(value)) return false;
  return Object.keys(value).some((key) => key.startsWith('$') || key.includes('.') || hasNoSqlOperators(value[key]));
}

export function cleanString(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function normalizeEmail(value) {
  return cleanString(value, 254).toLowerCase();
}

export function isValidObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value);
}

export function parsePositiveInt(value, fallback, min = 1, max = 50) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return Math.min(parsed, max);
}

export function isValidPassword(value) {
  return typeof value === 'string' && value.length >= 8 && value.length <= 72;
}

export function isValidPrice(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 && num <= 10000000;
}

export function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

export function isValidStock(value) {
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 && num <= 100000;
}

export function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  if (value.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateAddressInput(body) {
  const errors = [];
  const recipientName = cleanString(body?.recipientName, 80);
  const mobile = cleanString(body?.mobile, 15).replace(/\s+/g, '');
  const line1 = cleanString(body?.line1, 140);
  const line2 = cleanString(body?.line2, 140);
  const city = cleanString(body?.city, 80);
  const state = cleanString(body?.state, 80);
  const pinCode = cleanString(body?.pinCode, 10).replace(/\s+/g, '');
  const labelRaw = cleanString(body?.label, 20) || 'Home';
  const allowedLabels = ['Home', 'Work', 'Other'];
  const label = allowedLabels.includes(labelRaw) ? labelRaw : 'Home';
  const isDefault = Boolean(body?.isDefault);

  if (!recipientName || recipientName.length < 2) errors.push({ field: 'recipientName', message: 'Enter the recipient full name.' });
  if (!IN_MOBILE_REGEX.test(mobile)) errors.push({ field: 'mobile', message: 'Enter a valid 10-digit Indian mobile number.' });
  if (!line1 || line1.length < 4) errors.push({ field: 'line1', message: 'Enter address line 1.' });
  if (!city || city.length < 2) errors.push({ field: 'city', message: 'Enter a valid city.' });
  if (!state || state.length < 2) errors.push({ field: 'state', message: 'Enter a valid state.' });
  if (!IN_PIN_REGEX.test(pinCode)) errors.push({ field: 'pinCode', message: 'Enter a valid 6-digit Indian PIN code.' });

  return {
    errors,
    data: { recipientName, mobile, line1, line2, city, state, pinCode, label, isDefault },
  };
}

export function validateImageMagicBytes(buffer, mimetype) {
  if (!buffer || buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if (mimetype === 'image/jpeg' && isJpeg) return true;
  if (mimetype === 'image/png' && isPng) return true;
  if (mimetype === 'image/webp' && isWebp) return true;
  return false;
}
