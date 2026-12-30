import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { checkAuthenticationError, isRefreshing } from '@auth/api/handlers/tokenRefresh';

vi.mock('@shared/config/config', () => ({
  baseURL: 'http://localhost:8000',
}));

vi.mock('@auth/state/authState', () => ({
  invalidateUserInfoCache: vi.fn(),
}));

describe('tokenRefresh utils', () => {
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

  describe('checkAuthenticationError', () => {
    it('should detect code === "token_not_valid"', () => {
      const data = { code: 'token_not_valid' };
      expect(checkAuthenticationError(data, {})).toBe(true);
    });

    it('should detect detail containing "token not valid"', () => {
      const data = { detail: 'This token not valid anymore' };
      expect(checkAuthenticationError(data, {})).toBe(true);
    });

    it('should detect detail containing "Token is expired"', () => {
      const data = { detail: 'Token is expired' };
      expect(checkAuthenticationError(data, {})).toBe(true);
    });

    it('should detect detail containing "Invalid token"', () => {
      const data = { detail: 'Invalid token provided' };
      expect(checkAuthenticationError(data, {})).toBe(true);
    });

    it('should detect 401 status', () => {
      const response = { status: 401 };
      expect(checkAuthenticationError({}, response)).toBe(true);
    });

    it('should not detect 403 status as auth error (403 is authorization, not authentication)', () => {
      const response = { status: 403 };
      expect(checkAuthenticationError({}, response)).toBe(false);
    });

    it('should return false for 200 OK', () => {
      const response = { status: 200 };
      expect(checkAuthenticationError({}, response)).toBe(false);
    });

    it('should return false for empty data and response', () => {
      expect(checkAuthenticationError({}, {})).toBe(false);
    });

    it('should return false for null data', () => {
      expect(checkAuthenticationError(null, { status: 200 })).toBe(false);
    });

    it('should return false for undefined data', () => {
      expect(checkAuthenticationError(undefined, { status: 200 })).toBe(false);
    });

    it('should return false for 400 status (bad request, not auth error)', () => {
      const response = { status: 400 };
      expect(checkAuthenticationError({}, response)).toBe(false);
    });

    it('should return false for 500 status (server error, not auth error)', () => {
      const response = { status: 500 };
      expect(checkAuthenticationError({}, response)).toBe(false);
    });
  });

  describe('isRefreshing', () => {
    it('should expose isRefreshing function', () => {
      // Basic test that the function exists and returns a boolean
      expect(typeof isRefreshing).toBe('function');
      expect(typeof isRefreshing()).toBe('boolean');
    });
  });
});
