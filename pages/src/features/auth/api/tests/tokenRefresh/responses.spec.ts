import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { refreshToken } from '@auth/api/handlers/tokenRefresh';

vi.mock('@shared/config/config', () => ({
  baseURL: 'http://localhost:8000',
}));

vi.mock('@auth/state/authState', () => ({
  invalidateUserInfoCache: vi.fn(),
}));

describe('refreshToken', () => {
  let originalFetch;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    originalFetch = global.fetch;
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    global.fetch = originalFetch;
  });

  it('should make POST request to token refresh endpoint with credentials', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    const promise = refreshToken();
    await vi.runAllTimersAsync();
    await promise;

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/authn/token/refresh/',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      })
    );
    // Should NOT send a body (cookie-based refresh)
    expect(global.fetch.mock.calls[0][1].body).toBeUndefined();
  });

  it('should return true on successful refresh', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    const promise = refreshToken();
    await vi.runAllTimersAsync();
    const result = await promise;

    expect(result).toBe(true);
  });

  it('should return false on 401 response', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ code: 'token_not_valid' }),
    });

    const promise = refreshToken();
    await vi.runAllTimersAsync();
    const result = await promise;

    expect(result).toBe(false);
  });

  it('should return false on 403 response', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 403,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ detail: 'Token is expired' }),
    });

    const promise = refreshToken();
    await vi.runAllTimersAsync();
    const result = await promise;

    expect(result).toBe(false);
  });

  it('should return false on network error', async () => {
    global.fetch.mockRejectedValue(new Error('Network error'));

    const promise = refreshToken();
    await vi.runAllTimersAsync();
    const result = await promise;

    expect(result).toBe(false);
  });
});
