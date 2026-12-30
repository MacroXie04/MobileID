import { beforeEach, describe, expect, it, vi } from 'vitest';
import { login, userInfo } from '@auth/api/handlers/authApi';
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

  describe('login', () => {
    it('should call login endpoint with username and password', async () => {
      mockApiRequest.mockResolvedValueOnce({ message: 'Login successful' });

      const result = await login('testuser', 'password123');

      expect(mockApiRequest).toHaveBeenCalledWith('/authn/login/', {
        method: 'POST',
        body: { username: 'testuser', password: 'password123' },
      });
      expect(result).toEqual({ message: 'Login successful' });
    });

    it('should not store tokens locally (cookie-only auth)', async () => {
      mockApiRequest.mockResolvedValueOnce({ message: 'Login successful' });

      await login('user', 'pass');

      // No localStorage interaction expected
      expect(mockClearAuthCookies).not.toHaveBeenCalled();
    });

    it('should throw ApiError with detail for auth errors', async () => {
      const apiError = new ApiError('Error', 401, { detail: 'Custom error message' });
      mockApiRequest.mockRejectedValueOnce(apiError);

      try {
        await login('user', 'pass');
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error.message).toBe('Custom error message');
        expect(error.data.detail).toBe('Custom error message');
      }
    });

    it('should use default message when no detail provided', async () => {
      const apiError = new ApiError('Error', 401, {});
      mockApiRequest.mockRejectedValueOnce(apiError);

      try {
        await login('user', 'pass');
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error.message).toBe('Invalid username or password.');
      }
    });

    it('should re-throw non-ApiError errors', async () => {
      const networkError = new Error('Network failure');
      mockApiRequest.mockRejectedValueOnce(networkError);

      await expect(login('user', 'pass')).rejects.toThrow('Network failure');
    });
  });

  describe('userInfo', () => {
    it('should call apiRequest with user_info endpoint', async () => {
      const mockUser = { id: 1, username: 'testuser' };
      mockApiRequest.mockResolvedValue(mockUser);

      const result = await userInfo();

      expect(mockApiRequest).toHaveBeenCalledWith('/authn/user_info/');
      expect(result).toEqual(mockUser);
    });

    it('should return null on ApiError', async () => {
      const apiError = new ApiError('Not found', 404, {});
      mockApiRequest.mockRejectedValue(apiError);

      const result = await userInfo();

      expect(result).toBeNull();
    });

    it('should re-throw non-ApiError errors', async () => {
      const networkError = new Error('Network error');
      mockApiRequest.mockRejectedValue(networkError);

      await expect(userInfo()).rejects.toThrow('Network error');
    });
  });
});
