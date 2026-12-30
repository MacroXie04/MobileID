import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@shared/api/services/client';

const mockEnsureCsrfToken = vi.fn();

vi.mock('@shared/api/services/csrf', () => ({
  ensureCsrfToken: () => mockEnsureCsrfToken(),
}));

const mockAxios = vi.fn();

vi.mock('@shared/api/services/axios', () => ({
  default: (config) => mockAxios(config),
}));

describe('ApiError', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnsureCsrfToken.mockResolvedValue('mock-csrf-token');
  });

  it('should create error with message, status, and data', () => {
    const error = new ApiError('Something went wrong', 400, { field: 'Invalid' });

    expect(error.message).toBe('Something went wrong');
    expect(error.status).toBe(400);
    expect(error.data).toEqual({ field: 'Invalid' });
  });

  it('should have correct name property', () => {
    const error = new ApiError('Test error', 500, {});

    expect(error.name).toBe('ApiError');
  });

  it('should be an instance of Error', () => {
    const error = new ApiError('Test', 400, {});

    expect(error).toBeInstanceOf(Error);
  });
});
