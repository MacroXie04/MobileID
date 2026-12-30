import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { useBarcodeApi } from '@barcode';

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

describe('barcode API methods', () => {
  let originalFetch;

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
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  let barcodeApi;

  beforeEach(() => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ success: true }),
    });
    barcodeApi = useBarcodeApi();
  });

  it('apiGenerateBarcode should call POST /generate_barcode/', async () => {
    await barcodeApi.apiGenerateBarcode();

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/generate_barcode/',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('apiGetActiveProfile should call GET /active_profile/', async () => {
    await barcodeApi.apiGetActiveProfile();

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/active_profile/',
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('apiGetBarcodeDashboard should call GET /barcode_dashboard/', async () => {
    await barcodeApi.apiGetBarcodeDashboard();

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/barcode_dashboard/',
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('apiUpdateBarcodeSettings should call POST with body', async () => {
    const settings = { theme: 'dark' };
    await barcodeApi.apiUpdateBarcodeSettings(settings);

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/barcode_dashboard/',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(settings),
      })
    );
  });

  it('apiCreateBarcode should call PUT with barcode', async () => {
    await barcodeApi.apiCreateBarcode('12345678');

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/barcode_dashboard/',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ barcode: '12345678' }),
      })
    );
  });

  it('apiDeleteBarcode should call DELETE with barcode_id', async () => {
    await barcodeApi.apiDeleteBarcode('bc-123');

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/barcode_dashboard/',
      expect.objectContaining({
        method: 'DELETE',
        body: JSON.stringify({ barcode_id: 'bc-123' }),
      })
    );
  });

  it('apiUpdateBarcodeShare should call PATCH with share_with_others', async () => {
    await barcodeApi.apiUpdateBarcodeShare('bc-123', true);

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/barcode_dashboard/',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          barcode_id: 'bc-123',
          share_with_others: true,
        }),
      })
    );
  });

  it('apiUpdateBarcodeDailyLimit should call PATCH with daily_usage_limit', async () => {
    await barcodeApi.apiUpdateBarcodeDailyLimit('bc-123', 10);

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/barcode_dashboard/',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          barcode_id: 'bc-123',
          daily_usage_limit: 10,
        }),
      })
    );
  });

  it('apiCreateDynamicBarcodeWithProfile should call POST /dynamic_barcode/', async () => {
    const data = { profile: 'school', fields: {} };
    await barcodeApi.apiCreateDynamicBarcodeWithProfile(data);

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/dynamic_barcode/',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(data),
      })
    );
  });

  it('apiTransferDynamicBarcode should call POST /transfer_dynamic_barcode/', async () => {
    const htmlContent = '<html>barcode</html>';
    await barcodeApi.apiTransferDynamicBarcode(htmlContent);

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:8000/transfer_dynamic_barcode/',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ html: htmlContent }),
      })
    );
  });
});
