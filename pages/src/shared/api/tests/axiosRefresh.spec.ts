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

function refreshResponse(ok: boolean) {
  return { ok, status: ok ? 200 : 401, headers: { get: () => '' } };
}

async function loadApi(adapter: AxiosAdapter) {
  vi.resetModules();
  const auth = await import('@auth/api/handlers/authApi');
  const api = (await import('@shared/api/services/axios')).default;
  api.defaults.adapter = adapter;
  return { api, establishAuthenticatedSession: auth.establishAuthenticatedSession };
}

describe('Axios 401 refresh interceptor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    let href = '/dashboard';
    Object.defineProperty(window, 'location', {
      writable: true,
      value: {
        pathname: '/dashboard',
        get href() {
          return href;
        },
        set href(value: string) {
          href = value;
          mocks.redirect(value);
        },
      },
    });
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('refreshes and retries session restoration through real interceptors', async () => {
    let requestCount = 0;
    global.fetch = vi.fn().mockResolvedValue(refreshResponse(true));
    const { establishAuthenticatedSession } = await loadApi(async (config) => {
      requestCount += 1;
      return respond(config, requestCount === 1 ? 401 : 200, { id: 1, username: 'alice' });
    });

    await expect(establishAuthenticatedSession()).resolves.toEqual({ id: 1, username: 'alice' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(requestCount).toBe(2);
    expect(mocks.clearCookies).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it('shares one successful refresh and retries all concurrent requests', async () => {
    let resolveRefresh: (value: unknown) => void = () => {};
    global.fetch = vi.fn().mockReturnValue(
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
    );
    const attempts: Record<string, number> = {};
    const adapter = vi.fn(async (config) => {
      const url = config.url || '';
      attempts[url] = (attempts[url] || 0) + 1;
      return respond(config, attempts[url] === 1 ? 401 : 200, { url });
    });
    const { api } = await loadApi(adapter);

    const first = api.get('/first/');
    const second = api.get('/second/');
    await vi.waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    resolveRefresh(refreshResponse(true));

    const responses = await Promise.all([first, second]);
    expect(responses.map((response) => response.data)).toEqual([
      { url: '/first/' },
      { url: '/second/' },
    ]);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledTimes(4);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it('shares one failed refresh and redirects only once', async () => {
    let resolveRefresh: (value: unknown) => void = () => {};
    global.fetch = vi.fn().mockReturnValue(
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
    );
    const { api } = await loadApi(async (config) => respond(config, 401));

    const requests = [api.get('/first/'), api.get('/second/')];
    const settled = Promise.allSettled(requests);
    await vi.waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    resolveRefresh(refreshResponse(false));

    expect(await settled).toEqual([
      expect.objectContaining({ status: 'rejected' }),
      expect.objectContaining({ status: 'rejected' }),
    ]);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(mocks.clearCookies).toHaveBeenCalled();
    expect(mocks.clearStorage).toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledWith('/login');
  });

  it('clears authentication without another refresh when the retry stays 401', async () => {
    global.fetch = vi.fn().mockResolvedValue(refreshResponse(true));
    const adapter = vi.fn(async (config) => respond(config, 401));
    const { api } = await loadApi(adapter);

    await expect(api.get('/first/')).rejects.toMatchObject({ response: { status: 401 } });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(mocks.clearCookies).toHaveBeenCalledTimes(1);
    expect(mocks.redirect).toHaveBeenCalledTimes(1);
  });
});
