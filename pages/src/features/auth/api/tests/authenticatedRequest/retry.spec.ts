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

  it('should parse JSON responses', async () => {
    const responseData = { id: 1, name: 'Test' };
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve(responseData),
    });

    const result = await api.apiCallWithAutoRefresh('/test/');

    expect(result).toEqual(responseData);
  });

  it('should handle non-JSON responses gracefully', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('Not JSON')),
    });

    const result = await api.apiCallWithAutoRefresh('/test/');

    expect(result).toBeNull();
  });

  it('should retry once on authentication error', async () => {
    mockCheckAuthenticationError.mockReturnValueOnce(true).mockReturnValueOnce(false);
    mockRefreshToken.mockResolvedValue(true);

    global.fetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: () => Promise.resolve({ code: 'token_not_valid' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => 'application/json' },
        json: () => Promise.resolve({ success: true }),
      });

    const result = await api.apiCallWithAutoRefresh('/test/');

    expect(mockRefreshToken).toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ success: true });
  });

  it('should call handleTokenExpired after failed refresh', async () => {
    mockCheckAuthenticationError.mockReturnValue(true);
    mockRefreshToken.mockResolvedValue(false);
    mockHandleTokenExpired.mockResolvedValue(false);

    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ code: 'token_not_valid' }),
    });

    await expect(api.apiCallWithAutoRefresh('/test/')).rejects.toThrow('Token refresh failed');

    expect(mockHandleTokenExpired).toHaveBeenCalled();
  });

  it('should retry after successful token recovery', async () => {
    mockCheckAuthenticationError.mockReturnValueOnce(true).mockReturnValueOnce(false);
    mockRefreshToken.mockResolvedValue(false);
    mockHandleTokenExpired.mockResolvedValue(true); // Recovery succeeded

    global.fetch
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: () => Promise.resolve({}),
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => 'application/json' },
        json: () => Promise.resolve({ recovered: true }),
      });

    const result = await api.apiCallWithAutoRefresh('/test/');

    expect(result).toEqual({ recovered: true });
  });

  it('should throw after max retries exceeded', async () => {
    mockCheckAuthenticationError.mockReturnValue(true);
    mockRefreshToken.mockResolvedValue(true); // Refresh succeeds but auth still fails
    mockHandleTokenExpired.mockResolvedValue(false);

    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ code: 'token_not_valid' }),
    });

    await expect(api.apiCallWithAutoRefresh('/test/')).rejects.toThrow();
  });
});
