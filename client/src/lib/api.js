let memoryCsrfToken = '';

function readCookieToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export async function getCsrfToken() {
  const fromCookie = readCookieToken();
  if (fromCookie) {
    memoryCsrfToken = fromCookie;
    return fromCookie;
  }
  if (memoryCsrfToken) return memoryCsrfToken;

  try {
    const res = await fetch('/api/auth/csrf', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.csrfToken) {
        memoryCsrfToken = data.csrfToken;
        return memoryCsrfToken;
      }
    }
  } catch {
    // Ignorar error de red y dejar que api() maneje la respuesta
  }
  return '';
}

export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = await getCsrfToken();
    if (token) headers['X-CSRF-Token'] = token;
  }

  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers,
    method,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (data && typeof data.csrfToken === 'string' && data.csrfToken) {
    memoryCsrfToken = data.csrfToken;
  }
  if (!res.ok) {
    throw new Error(data.message || `Error ${res.status}`);
  }
  return data;
}