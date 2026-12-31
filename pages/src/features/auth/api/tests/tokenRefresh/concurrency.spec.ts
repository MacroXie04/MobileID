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

  it('should handle non-JSON response gracefully', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'text/html' }, // Not JSON
      json: () => Promise.reject(new Error('Not JSON')),
    });

    const promise = refreshToken();
    await vi.runAllTimersAsync();
    const result = await promise;

    // Should return true because res.ok is true (cookie-based, no body check)
    expect(result).toBe(true);
  });

  it('should handle JSON parse error gracefully', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.reject(new Error('Invalid JSON')),
    });

    const promise = refreshToken();
    await vi.runAllTimersAsync();
    const result = await promise;

    // Should return true because res.ok is true
    expect(result).toBe(true);
  });

  it('should reuse in-flight refresh promise (prevent duplicate requests)', async () => {
    let resolveFirst;
    const firstFetchPromise = new Promise((resolve) => {
      resolveFirst = resolve;
    });

    global.fetch.mockReturnValue(firstFetchPromise);

    // Start first refresh
    const promise1 = refreshToken();
    const promise2 = refreshToken();
    const promise3 = refreshToken();

    // All should be waiting for the same promise
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // Resolve the fetch
    resolveFirst({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    await vi.runAllTimersAsync();

    const [result1, result2, result3] = await Promise.all([promise1, promise2, promise3]);

    expect(result1).toBe(true);
    expect(result2).toBe(true);
    expect(result3).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('should clear activeRefreshTokenPromise after completion', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    const promise1 = refreshToken();
    await vi.runAllTimersAsync();
    await promise1;

    // Start a new refresh - should make a new fetch call
    const promise2 = refreshToken();
    await vi.runAllTimersAsync();
    await promise2;

    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('should share the same promise for concurrent callers (no timeout wrapper)', async () => {
    let resolveFirst;
    const firstFetchPromise = new Promise((resolve) => {
      resolveFirst = resolve;
    });

    global.fetch.mockReturnValue(firstFetchPromise);

    // Start first refresh
    const promise1 = refreshToken();
    // Second caller gets the exact same promise reference
    const promise2 = refreshToken();

    // Only one fetch should have been made
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // Resolve the fetch — both callers should get the same result
    resolveFirst({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ code: 'token_not_valid' }),
    });

    await vi.runAllTimersAsync();

    const [result1, result2] = await Promise.all([promise1, promise2]);
    expect(result1).toBe(false);
    expect(result2).toBe(false);
  });
});
