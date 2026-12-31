import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthenticatedRequest } from '@auth/api/handlers/useAuthenticatedRequest';

vi.mock('@shared/config/config', () => ({
  baseURL: 'http://localhost:8000',
}));

const mockGetCookie = vi.fn();

vi.mock('@shared/utils/services/cookie', () => ({
  getCookie: () => mockGetCookie(),
}));

const mockCheckAuthenticationError = vi.fn();

const mockRefreshToken = vi.fn();

const mockHandleTokenExpired = vi.fn();

vi.mock('@auth/composables/token/useToken', () => ({
  useToken: () => ({
    checkAuthenticationError: mockCheckAuthenticationError,
    refreshToken: mockRefreshToken,
    handleTokenExpired: mockHandleTokenExpired,
  }),
}));

const mockTriggerWakeup = vi.fn();

vi.mock('@shared/composables/api/useServerWakeup', () => ({
  useServerWakeup: () => ({
    triggerWakeup: mockTriggerWakeup,
  }),
}));

const mockEnsureCsrfToken = vi.fn();

vi.mock('@shared/api/services/csrf', () => ({
  ensureCsrfToken: () => mockEnsureCsrfToken(),
}));

describe('apiCallWithAutoRefresh', () => {
  let originalFetch;

  let api;

  beforeEach(() => {
    vi.clearAllMocks();
    originalFetch = global.fetch;
    global.fetch = vi.fn();

    // Default mock implementations
    mockGetCookie.mockReturnValue('csrf-token');
    mockCheckAuthenticationError.mockReturnValue(false);
    mockRefreshToken.mockResolvedValue(true);
    mockHandleTokenExpired.mockResolvedValue(false);
    mockEnsureCsrfToken.mockResolvedValue('csrf-token');

    api = useAuthenticatedRequest();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('should prepend baseURL to relative URLs', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ success: true }),
    });

    await api.apiCallWithAutoRefresh('/test/endpoint/');

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/test/endpoint/',
      expect.any(Object)
    );
  });

  it('should leave absolute URLs unchanged', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ success: true }),
    });

    await api.apiCallWithAutoRefresh('https://other-api.com/endpoint/');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://other-api.com/endpoint/',
      expect.any(Object)
    );
  });

  it('should NOT add Authorization header (cookie-only auth)', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    await api.apiCallWithAutoRefresh('/test/');

    const fetchCall = global.fetch.mock.calls[0][1];
    expect(fetchCall.headers.Authorization).toBeUndefined();
  });

  it('should add X-CSRFToken header for non-GET requests', async () => {
    mockGetCookie.mockReturnValue('my-csrf-token');
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    await api.apiCallWithAutoRefresh('/test/', { method: 'POST' });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({
          'X-CSRFToken': 'my-csrf-token',
        }),
      })
    );
  });

  it('should fetch CSRF token if not available in cookie for POST', async () => {
    mockGetCookie.mockReturnValue(null);
    mockEnsureCsrfToken.mockResolvedValue('fetched-csrf-token');
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    await api.apiCallWithAutoRefresh('/test/', { method: 'POST' });

    expect(mockEnsureCsrfToken).toHaveBeenCalled();
  });

  it('should not fetch CSRF token for GET requests', async () => {
    mockGetCookie.mockReturnValue(null);
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    await api.apiCallWithAutoRefresh('/test/', { method: 'GET' });

    expect(mockEnsureCsrfToken).not.toHaveBeenCalled();
  });
});
