export function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, pagination = undefined } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (pagination) {
    payload.pagination = pagination;
  }
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 400, message = 'Request failed', code = 'REQUEST_ERROR', details = undefined } = {}) {
  const payload = {
    success: false,
    message,
    code,
  };
  if (details && details.length > 0) {
    payload.details = details;
  }
  return res.status(statusCode).json(payload);
}

export function createAppError(statusCode, message, code = 'REQUEST_ERROR', details = undefined) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  if (details) err.details = details;
  return err;
}
