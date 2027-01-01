const API_BASE = (import.meta.env?.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

let memoryCsrfToken = '';

function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'REQUEST_FAILED', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function clearCsrfCache() {
  memoryCsrfToken = '';
}

export async function ensureCsrfToken({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cookieToken = readCookie('cartora_csrf');
    if (cookieToken) {
      memoryCsrfToken = cookieToken;
      return cookieToken;
    }
    if (memoryCsrfToken) return memoryCsrfToken;
  } else {
    memoryCsrfToken = '';
  }

  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'X-Requested-With': 'CartoraSPA' },
    });
    const json = await res.json().catch(() => null);
    const token = json?.data?.csrfToken || readCookie('cartora_csrf') || '';
    memoryCsrfToken = token;
    return token;
  } catch {
    memoryCsrfToken = '';
    return '';
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    isFormData = false,
    timeoutMs = 15000,
    idempotencyKey,
    cache,
    _retriedCsrf = false,
  } = options;

  const upperMethod = method.toUpperCase();
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(upperMethod);
  const requestHeaders = {
    'X-Requested-With': 'CartoraSPA',
    ...headers,
  };

  if (idempotencyKey) {
    requestHeaders['Idempotency-Key'] = idempotencyKey;
  }

  if (isMutation) {
    const csrf = await ensureCsrfToken({ forceRefresh: _retriedCsrf });
    if (csrf) requestHeaders['X-CSRF-Token'] = csrf;
  }

  if (!isFormData && body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: upperMethod,
      credentials: 'include',
      headers: requestHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      ...(cache ? { cache } : {}),
      signal: controller.signal,
    });

    const payload = await res.json().catch(() => null);

    if (payload?.data?.csrfToken && typeof payload.data.csrfToken === 'string') {
      memoryCsrfToken = payload.data.csrfToken;
    }

    if (res.status === 401 || path === '/api/v1/auth/logout') {
      memoryCsrfToken = '';
    }

    if (!res.ok || payload?.success === false) {
      if (isMutation && !_retriedCsrf && res.status === 403 && payload?.code === 'CSRF_INVALID') {
        clearTimeout(timer);
        return apiRequest(path, { ...options, _retriedCsrf: true });
      }

      throw new ApiError(
        payload?.message || `Request failed (${res.status}).`,
        {
          status: res.status,
          code: payload?.code || 'REQUEST_FAILED',
          details: payload?.details || null,
        }
      );
    }

    return payload;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') {
      throw new ApiError('The request timed out. Please try again.', {
        status: 408,
        code: 'TIMEOUT',
      });
    }
    throw new ApiError('Unable to reach the Cartora server right now.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timer);
  }
}
