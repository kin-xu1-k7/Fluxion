import axios from 'axios';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || '';
const apiBaseUrl = rawBaseUrl.trim().replace(/\/+$/, '');

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function extractRateLimitHeaders(headers = {}) {
  const get = (name) => {
    const val = headers[name] ?? headers[name.toLowerCase()];
    return val !== undefined && val !== null && val !== '' ? String(val) : null;
  };

  return {
    'X-RateLimit-Limit': get('x-ratelimit-limit'),
    'X-RateLimit-Remaining': get('x-ratelimit-remaining'),
    'X-RateLimit-Reset': get('x-ratelimit-reset'),
    'Retry-After': get('retry-after'),
  };
}

export async function checkHealth() {
  const start = performance.now();
  try {
    const response = await api.get('/api/v1/health');
    return {
      ok: true,
      status: response.status,
      data: response.data,
      latencyMs: Math.round(performance.now() - start),
    };
  } catch (error) {
    if (error.response) {
      return {
        ok: false,
        status: error.response.status,
        data: error.response.data,
        message: 'Backend responded with an unexpected status.',
      };
    }
    return {
      ok: false,
      status: 0,
      data: null,
      message:
        'Backend unavailable. When running locally, ensure Spring Boot is listening on http://localhost:8081.',
    };
  }
}

export async function checkRateLimit(payload) {
  const start = performance.now();
  try {
    const response = await api.post('/api/v1/ratelimit/check', payload, {
      validateStatus: (status) => status === 200 || status === 429,
    });
    const latencyMs = Math.round(performance.now() - start);
    const headers = extractRateLimitHeaders(response.headers);

    return {
      kind: response.status === 200 ? 'allowed' : 'rejected',
      status: response.status,
      data: response.data,
      headers,
      latencyMs,
      rawJson: JSON.stringify(response.data, null, 2),
    };
  } catch (error) {
    const latencyMs = Math.round(performance.now() - start);

    if (error.response) {
      const { status, data, headers } = error.response;
      return {
        kind: status === 400 ? 'invalid' : 'server-error',
        status,
        data,
        headers: extractRateLimitHeaders(headers),
        latencyMs,
        rawJson: JSON.stringify(data, null, 2),
        errorMessage:
          data?.message || data?.error || `Request failed with HTTP ${status}.`,
      };
    }

    return {
      kind: 'network-error',
      status: 0,
      data: null,
      headers: extractRateLimitHeaders({}),
      latencyMs,
      rawJson: JSON.stringify(
        {
          error: 'Network Error',
          message:
            'Could not reach /api/v1/ratelimit/check. Ensure the FLUXION backend is running.',
        },
        null,
        2
      ),
      errorMessage:
        'Could not reach the FLUXION backend. Locally, start Spring Boot on http://localhost:8081 so the Vite proxy can forward /api requests.',
    };
  }
}
