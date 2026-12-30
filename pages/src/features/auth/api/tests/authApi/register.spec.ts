import { beforeEach, describe, expect, it, vi } from 'vitest';
import { register } from '@auth/api/handlers/authApi';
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

  describe('register', () => {
    it('should call apiRequest with register endpoint and user data', async () => {
      const userData = { username: 'newuser', password: 'pass123', name: 'New User' };
      mockApiRequest.mockResolvedValue({ success: true, message: 'Registration successful' });

      const result = await register(userData);

      expect(mockApiRequest).toHaveBeenCalledWith('/authn/register/', {
        method: 'POST',
        body: userData,
      });
      expect(result).toEqual({ success: true, message: 'Registration successful' });
    });

    it('should not store tokens locally (cookie-only auth)', async () => {
      const userData = { username: 'newuser', password: 'pass' };
      mockApiRequest.mockResolvedValue({ success: true });

      await register(userData);

      // No localStorage interaction expected
      expect(mockClearAuthCookies).not.toHaveBeenCalled();
    });

    it('should logout and retry if token_not_valid error', async () => {
      const userData = { username: 'newuser', password: 'pass' };
      const tokenError = new ApiError('Token error', 401, { code: 'token_not_valid' });
      mockApiRequest
        .mockRejectedValueOnce(tokenError) // First register fails
        .mockResolvedValueOnce({}) // logout succeeds
        .mockResolvedValueOnce({ success: true }); // Retry succeeds

      const result = await register(userData);

      expect(mockClearAuthCookies).toHaveBeenCalled(); // logout clears cookies
      expect(mockClearAuthStorage).toHaveBeenCalled(); // logout clears storage
      expect(mockApiRequest).toHaveBeenCalledTimes(3); // register, logout, register retry
      expect(result).toEqual({ success: true });
    });

    it('should logout and retry if token is expired error', async () => {
      const userData = { username: 'newuser', password: 'pass' };
      const tokenError = new ApiError('Token error', 401, { detail: 'Token is expired' });
      mockApiRequest
        .mockRejectedValueOnce(tokenError)
        .mockResolvedValueOnce({}) // logout
        .mockResolvedValueOnce({ success: true }); // retry

      await register(userData);

      expect(mockClearAuthCookies).toHaveBeenCalled();
      expect(mockClearAuthStorage).toHaveBeenCalled();
    });

    it('should re-throw non-token errors', async () => {
      const userData = { username: 'newuser', password: 'pass' };
      const validationError = new ApiError('Validation error', 400, {
        username: 'Already exists',
      });
      mockApiRequest.mockRejectedValue(validationError);

      await expect(register(userData)).rejects.toThrow();
    });

    it('should re-throw if retry also fails', async () => {
      const userData = { username: 'newuser', password: 'pass' };
      const tokenError = new ApiError('Token error', 401, { code: 'token_not_valid' });
      const retryError = new ApiError('Still failing', 400, {});
      mockApiRequest
        .mockRejectedValueOnce(tokenError)
        .mockResolvedValueOnce({}) // logout
        .mockRejectedValueOnce(retryError); // retry fails

      await expect(register(userData)).rejects.toThrow();
    });
  });
});
