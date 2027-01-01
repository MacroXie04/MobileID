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

  it('should trigger wakeup on 502 errors', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 502,
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('Not JSON')),
    });

    await expect(api.apiCallWithAutoRefresh('/test/')).rejects.toThrow(
      'Server unavailable - wakeup triggered'
    );

    expect(mockTriggerWakeup).toHaveBeenCalled();
  });

  it('should trigger wakeup on 503 errors', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 503,
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('Not JSON')),
    });

    await expect(api.apiCallWithAutoRefresh('/test/')).rejects.toThrow();

    expect(mockTriggerWakeup).toHaveBeenCalled();
  });

  it('should trigger wakeup on 504 errors', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 504,
      headers: { get: () => 'text/html' },
      json: () => Promise.reject(new Error('Not JSON')),
    });

    await expect(api.apiCallWithAutoRefresh('/test/')).rejects.toThrow();

    expect(mockTriggerWakeup).toHaveBeenCalled();
  });

  it('should trigger wakeup on network errors', async () => {
    global.fetch.mockRejectedValue(new Error('Failed to fetch'));

    await expect(api.apiCallWithAutoRefresh('/test/')).rejects.toThrow();

    expect(mockTriggerWakeup).toHaveBeenCalled();
  });

  it('should throw with status and errors for validation errors (400)', async () => {
    const errorResponse = {
      detail: 'Validation failed',
      errors: { field: ['Invalid value'] },
    };
    global.fetch.mockResolvedValue({
      ok: false,
      status: 400,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve(errorResponse),
    });

    try {
      await api.apiCallWithAutoRefresh('/test/', { method: 'POST' });
      expect.fail('Should have thrown');
    } catch (error) {
      expect(error.status).toBe(400);
      expect(error.errors).toEqual({ field: ['Invalid value'] });
    }
  });

  it('should preserve HTTP errors with message-only responses', async () => {
    const errorResponse = {
      status: 'error',
      message: 'Daily usage limit of 2 scans has been reached',
    };
    global.fetch.mockResolvedValue({
      ok: false,
      status: 409,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve(errorResponse),
    });

    await expect(api.apiCallWithAutoRefresh('/test/', { method: 'POST' })).rejects.toMatchObject({
      status: 409,
      responseData: errorResponse,
    });
  });

  it('should set up abort controller with timeout', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    await api.apiCallWithAutoRefresh('/test/');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it('should set credentials to include', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({}),
    });

    await api.apiCallWithAutoRefresh('/test/');

    expect(global.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ credentials: 'include' })
    );
  });
});
