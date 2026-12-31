import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from '@shared/api/services/client';

const mockEnsureCsrfToken = vi.fn();

vi.mock('@shared/api/services/csrf', () => ({
  ensureCsrfToken: () => mockEnsureCsrfToken(),
}));

const mockAxios = vi.fn();

vi.mock('@shared/api/services/axios', () => ({
  default: (config) => mockAxios(config),
}));

describe('apiRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnsureCsrfToken.mockResolvedValue('mock-csrf-token');
  });

  it('should throw ApiError with status and data on HTTP error', async () => {
    const errorResponse = {
      response: {
        status: 400,
        data: { detail: 'Bad request', errors: { field: 'Invalid' } },
      },
    };
    mockAxios.mockRejectedValue(errorResponse);

    await expect(apiRequest('/api/test/', { method: 'POST' })).rejects.toThrow(ApiError);

    try {
      await apiRequest('/api/test/', { method: 'POST' });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error.status).toBe(400);
      expect(error.data).toEqual({ detail: 'Bad request', errors: { field: 'Invalid' } });
    }
  });

  it('should use detail field for error message when available', async () => {
    const errorResponse = {
      response: {
        status: 401,
        data: { detail: 'Invalid credentials' },
      },
    };
    mockAxios.mockRejectedValue(errorResponse);

    try {
      await apiRequest('/api/test/', { method: 'POST' });
    } catch (error) {
      expect(error.message).toBe('Invalid credentials');
    }
  });

  it('should use message field for error message when detail not available', async () => {
    const errorResponse = {
      response: {
        status: 500,
        data: { message: 'Internal server error' },
      },
    };
    mockAxios.mockRejectedValue(errorResponse);

    try {
      await apiRequest('/api/test/');
    } catch (error) {
      expect(error.message).toBe('Internal server error');
    }
  });

  it('should stringify error data when no message/detail available', async () => {
    const errorResponse = {
      response: {
        status: 422,
        data: { field1: 'error1', field2: 'error2' },
      },
    };
    mockAxios.mockRejectedValue(errorResponse);

    try {
      await apiRequest('/api/test/', { method: 'POST' });
    } catch (error) {
      expect(error.message).toContain('field1');
      expect(error.message).toContain('error1');
    }
  });

  it('should throw generic error on network error (no response)', async () => {
    const networkError = {
      request: {},
      message: 'Network Error',
    };
    mockAxios.mockRejectedValue(networkError);

    await expect(apiRequest('/api/test/')).rejects.toThrow('Network Error: No response received');
  });

  it('should re-throw original error if neither response nor request exists', async () => {
    const setupError = new Error('Setup error');
    mockAxios.mockRejectedValue(setupError);

    await expect(apiRequest('/api/test/')).rejects.toThrow('Setup error');
  });

  it('should handle case-insensitive method names for CSRF checking', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    // Lowercase 'post' should still trigger CSRF token fetch
    await apiRequest('/api/test/', { method: 'post' });

    // CSRF check should work with case-insensitive method
    expect(mockEnsureCsrfToken).toHaveBeenCalled();
    // The axios call is made with the method from options
    expect(mockAxios).toHaveBeenCalled();
  });

  it('should set url correctly', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/users/123/');

    expect(mockAxios).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/users/123/',
      })
    );
  });
});
