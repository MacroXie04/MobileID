import { beforeEach, describe, expect, it, vi } from 'vitest';
import { establishAuthenticatedSession, logout } from '@auth/api/handlers/authApi';
import { ApiError } from '@shared/api/services/client';

const mockApiRequest = vi.fn();

vi.mock('@shared/api/services/client', () => ({
  ApiError: class ApiError extends Error {
    constructor(message, status, data) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.data = data;
    }
  },
  apiRequest: (...args) => mockApiRequest(...args),
}));

const mockClearAuthCookies = vi.fn();

const mockClearAuthStorage = vi.fn();

vi.mock('@shared/utils/services/cookie', () => ({
  clearAuthCookies: () => mockClearAuthCookies(),
  clearAuthStorage: () => mockClearAuthStorage(),
}));

const mockRefreshToken = vi.fn();

vi.mock('@auth/api/handlers/tokenRefresh', () => ({
  refreshToken: () => mockRefreshToken(),
}));

describe('auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('establishAuthenticatedSession', () => {
    it('should return the current user when session is already available', async () => {
      const mockUser = { id: 1, username: 'testuser' };
      mockApiRequest.mockResolvedValueOnce(mockUser);

      const result = await establishAuthenticatedSession();

      expect(result).toEqual(mockUser);
      expect(mockRefreshToken).not.toHaveBeenCalled();
    });

    it('should refresh once when the first session lookup returns unauthenticated', async () => {
      const mockUser = { id: 1, username: 'testuser' };
      mockApiRequest
        .mockRejectedValueOnce(new ApiError('Unauthorized', 401, {}))
        .mockResolvedValueOnce(mockUser);
      mockRefreshToken.mockResolvedValueOnce(true);

      const result = await establishAuthenticatedSession();

      expect(mockRefreshToken).toHaveBeenCalledTimes(1);
      expect(mockApiRequest).toHaveBeenNthCalledWith(1, '/authn/user_info/');
      expect(mockApiRequest).toHaveBeenNthCalledWith(2, '/authn/user_info/');
      expect(result).toEqual(mockUser);
    });

    it('should return null when refresh cannot restore the session', async () => {
      mockApiRequest.mockRejectedValueOnce(new ApiError('Unauthorized', 401, {}));
      mockRefreshToken.mockResolvedValueOnce(false);

      const result = await establishAuthenticatedSession();

      expect(mockRefreshToken).toHaveBeenCalledTimes(1);
      expect(result).toBeNull();
    });

    it('should re-throw server errors from the initial session lookup', async () => {
      mockApiRequest.mockRejectedValueOnce(new ApiError('Server error', 500, {}));

      await expect(establishAuthenticatedSession()).rejects.toThrow('Server error');
      expect(mockRefreshToken).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('should call apiRequest with logout endpoint', async () => {
      mockApiRequest.mockResolvedValue({});

      await logout();

      expect(mockApiRequest).toHaveBeenCalledWith('/authn/logout/', { method: 'POST' });
    });

    it('should clear auth cookies and storage even on success', async () => {
      mockApiRequest.mockResolvedValue({});

      await logout();

      expect(mockClearAuthCookies).toHaveBeenCalled();
      expect(mockClearAuthStorage).toHaveBeenCalled();
    });

    it('should clear auth cookies and storage even on error', async () => {
      mockApiRequest.mockRejectedValue(new Error('Server error'));

      await logout();

      expect(mockClearAuthCookies).toHaveBeenCalled();
      expect(mockClearAuthStorage).toHaveBeenCalled();
    });

    it('should not throw on API error', async () => {
      mockApiRequest.mockRejectedValue(new Error('Server error'));

      // Should not throw
      await expect(logout()).resolves.toBeUndefined();
    });
  });
});
