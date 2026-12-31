import multer from 'multer';
import { sendError } from '../utils/apiResponse.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image size must be 5 MB or less.'
        : 'Invalid image upload request.';
    return sendError(res, { statusCode: 400, message, code: 'UPLOAD_VALIDATION_ERROR' });
  }

  if (err?.type === 'entity.parse.failed') {
    return sendError(res, {
      statusCode: 400,
      message: 'Malformed JSON request body.',
      code: 'MALFORMED_JSON',
    });
  }

  if (err?.name === 'CastError') {
    return sendError(res, {
      statusCode: 400,
      message: 'Invalid identifier provided.',
      code: 'INVALID_ID',
    });
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, {
      statusCode: 400,
      message: details[0]?.message || 'Validation failed.',
      code: 'VALIDATION_ERROR',
      details,
    });
  }

  if (err?.code === 11000) {
    return sendError(res, {
      statusCode: 409,
      message: 'A record with this unique value already exists.',
      code: 'DUPLICATE_CONFLICT',
    });
  }

  const statusCode = err?.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message =
    statusCode < 500
      ? err.message
      : 'Something went wrong. Please try again.';
  const code = err?.code && typeof err.code === 'string' ? err.code : statusCode < 500 ? 'REQUEST_ERROR' : 'SERVER_ERROR';

  if (statusCode >= 500) {
    console.error('[server-error]', code, err?.message || 'Unexpected error');
  }

  return sendError(res, {
    statusCode,
    message,
    code,
    details: statusCode < 500 ? err.details : undefined,
  });
}
