import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError } from 'axios';
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const mocks = vi.hoisted(() => ({
  clearCookies: vi.fn(),
  clearStorage: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock('@shared/config/config', () => ({ baseURL: 'https://api.example.test' }));
vi.mock('@shared/utils/services/cookie', () => ({
  clearAuthCookies: mocks.clearCookies,
  clearAuthStorage: mocks.clearStorage,
  getCookie: vi.fn(),
}));

const originalFetch = global.fetch;

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown = {}) {
  const response: AxiosResponse = {
    data,
    status,
    statusText: String(status),
    headers: {},
    config,
  };
  if (status >= 400) {
    throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
  }
  return response;
}

function setLocation(pathname: string) {
  let href = pathname;
  Object.defineProperty(window, 'location', {
    writable: true,
    value: {
      pathname,
      get href() {
        return href;
      },
      set href(value: string) {
        href = value;
        mocks.redirect(value);
      },
    },
  });
}

async function loadApi(adapter: AxiosAdapter) {
  vi.resetModules();
  await import('@auth/api/handlers/authApi');
  const api = (await import('@shared/api/services/axios')).default;
  api.defaults.adapter = adapter;
  return api;
}

describe('shared Axios client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setLocation('/dashboard');
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('creates the instance with the configured credentials and CSRF settings', async () => {
    const api = await loadApi(vi.fn());

    expect(api.defaults).toMatchObject({
      baseURL: 'https://api.example.test',
      withCredentials: true,
      xsrfCookieName: 'csrftoken',
      xsrfHeaderName: 'X-CSRFToken',
    });
    expect(api.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('passes successful responses through the real interceptor chain', async () => {
    const api = await loadApi(async (config) => respond(config, 200, { ok: true }));

    await expect(api.get('/status/')).resolves.toMatchObject({
      status: 200,
      data: { ok: true },
    });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('passes through non-401 errors without refreshing', async () => {
    const api = await loadApi(async (config) => respond(config, 500));

    await expect(api.get('/status/')).rejects.toMatchObject({ response: { status: 500 } });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(mocks.clearCookies).not.toHaveBeenCalled();
  });

  it('clears authentication without redirecting on the login page', async () => {
    setLocation('/login');
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => '' },
    });
    const api = await loadApi(async (config) => respond(config, 401));

    await expect(api.get('/authn/user_info/')).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(mocks.clearCookies).toHaveBeenCalledTimes(1);
    expect(mocks.clearStorage).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it('refreshes authentication and retries the original request', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => '' },
    });
    let attempts = 0;
    const adapter = vi.fn(async (config) => {
      attempts += 1;
      return respond(config, attempts === 1 ? 401 : 200, { id: 1 });
    });
    const api = await loadApi(adapter);

    await expect(api.get('/authn/user_info/')).resolves.toMatchObject({
      status: 200,
      data: { id: 1 },
    });
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(mocks.clearCookies).not.toHaveBeenCalled();
  });

  it('stops refreshing when the retried request is still unauthorized', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => '' },
    });
    const api = await loadApi(async (config) => respond(config, 401));

    await expect(api.get('/authn/user_info/')).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(mocks.clearCookies).toHaveBeenCalledTimes(1);
    expect(mocks.clearStorage).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith('/login');
  });
});
