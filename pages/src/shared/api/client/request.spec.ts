import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@shared/api/services/client';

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

  it('should call ensureCsrfToken for POST requests', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'POST' });

    expect(mockEnsureCsrfToken).toHaveBeenCalled();
  });

  it('should call ensureCsrfToken for PUT requests', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'PUT' });

    expect(mockEnsureCsrfToken).toHaveBeenCalled();
  });

  it('should call ensureCsrfToken for DELETE requests', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'DELETE' });

    expect(mockEnsureCsrfToken).toHaveBeenCalled();
  });

  it('should call ensureCsrfToken for PATCH requests', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'PATCH' });

    expect(mockEnsureCsrfToken).toHaveBeenCalled();
  });

  it('should NOT call ensureCsrfToken for GET requests', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'GET' });

    expect(mockEnsureCsrfToken).not.toHaveBeenCalled();
  });

  it('should NOT call ensureCsrfToken for HEAD requests', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'HEAD' });

    expect(mockEnsureCsrfToken).not.toHaveBeenCalled();
  });

  it('should NOT call ensureCsrfToken for OPTIONS requests', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'OPTIONS' });

    expect(mockEnsureCsrfToken).not.toHaveBeenCalled();
  });

  it('should default to GET method', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/');

    expect(mockAxios).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
      })
    );
    expect(mockEnsureCsrfToken).not.toHaveBeenCalled();
  });

  it('should pass headers from options', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', {
      method: 'GET',
      headers: { 'X-Custom-Header': 'value' },
    });

    expect(mockAxios).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: { 'X-Custom-Header': 'value' },
      })
    );
  });

  it('should pass body as data to axios', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', {
      method: 'POST',
      body: { username: 'test', password: 'pass' },
    });

    expect(mockAxios).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { username: 'test', password: 'pass' },
      })
    );
  });

  it('should not include body in config (mapped to data)', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', {
      method: 'POST',
      body: { test: 'data' },
    });

    const callConfig = mockAxios.mock.calls[0][0];
    expect(callConfig.body).toBeUndefined();
    expect(callConfig.data).toEqual({ test: 'data' });
  });

  it('should set withCredentials based on options (true)', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', {
      method: 'GET',
      withCredentials: true,
    });

    expect(mockAxios).toHaveBeenCalledWith(
      expect.objectContaining({
        withCredentials: true,
      })
    );
  });

  it('should set withCredentials based on options (false)', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', {
      method: 'GET',
      withCredentials: false,
    });

    expect(mockAxios).toHaveBeenCalledWith(
      expect.objectContaining({
        withCredentials: false,
      })
    );
  });

  it('should default withCredentials to true', async () => {
    mockAxios.mockResolvedValue({ data: { success: true } });

    await apiRequest('/api/test/', { method: 'GET' });

    expect(mockAxios).toHaveBeenCalledWith(
      expect.objectContaining({
        withCredentials: true,
      })
    );
  });

  it('should return response.data on success', async () => {
    const responseData = { id: 1, name: 'Test' };
    mockAxios.mockResolvedValue({ data: responseData });

    const result = await apiRequest('/api/test/');

    expect(result).toEqual(responseData);
  });
});
