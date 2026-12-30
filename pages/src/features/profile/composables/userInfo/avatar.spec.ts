import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUserInfo } from '@profile/composables/facades/useUserInfo';

const {
  mockUserInfoApi,
  mockApiCallWithAutoRefresh,
  mockHasAuthTokens,
  mockGetUserInfoState,
  mockRefreshToken,
  mockHandleTokenExpired,
} = vi.hoisted(() => ({
  mockUserInfoApi: vi.fn(),
  mockApiCallWithAutoRefresh: vi.fn(),
  mockHasAuthTokens: vi.fn(),
  mockGetUserInfoState: vi.fn(),
  mockRefreshToken: vi.fn(),
  mockHandleTokenExpired: vi.fn(),
}));

vi.mock('@shared/config/config', () => ({
  baseURL: 'http://localhost:8000',
}));

vi.mock('@auth', () => ({
  userInfo: (...args) => mockUserInfoApi(...args),
  getUserInfo: () => mockGetUserInfoState(),
  useAuthenticatedRequest: () => ({
    apiCallWithAutoRefresh: mockApiCallWithAutoRefresh,
  }),
  useToken: () => ({
    refreshToken: mockRefreshToken,
    handleTokenExpired: mockHandleTokenExpired,
  }),
}));

vi.mock('@shared/utils/services/cookie', () => ({
  hasAuthTokens: () => mockHasAuthTokens(),
}));

function makeFetchResponse({ ok = true, status = 200, blob } = {}) {
  return {
    ok,
    status,
    blob: vi.fn(async () => blob ?? new Blob(['avatar-bytes'])),
  };
}

describe('useUserInfo', () => {
  let originalFetch;

  let createdBlobUrls;

  let revokedBlobUrls;

  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock returns — individual tests override as needed.
    mockGetUserInfoState.mockReturnValue(null);
    mockHasAuthTokens.mockReturnValue(true);
    mockRefreshToken.mockResolvedValue(true);
    mockHandleTokenExpired.mockResolvedValue(undefined);

    // Track blob URL lifecycle — jsdom doesn't implement these.
    createdBlobUrls = [];
    revokedBlobUrls = [];
    let counter = 0;
    global.URL.createObjectURL = vi.fn(() => {
      counter += 1;
      const url = `blob:mock/${counter}`;
      createdBlobUrls.push(url);
      return url;
    });
    global.URL.revokeObjectURL = vi.fn((url) => {
      revokedBlobUrls.push(url);
    });

    originalFetch = global.fetch;
    global.fetch = vi.fn();

    // Reset the module-level state between tests (refs are shared across calls).
    useUserInfo().clearUserProfile();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    delete global.URL.createObjectURL;
    delete global.URL.revokeObjectURL;
  });

  describe('loadAvatar', () => {
    it('creates a blob URL when the fetch succeeds', async () => {
      global.fetch.mockResolvedValue(makeFetchResponse({ ok: true }));

      const { loadAvatar, avatarSrc } = useUserInfo();
      await loadAvatar();

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:8000/authn/user_img/',
        expect.objectContaining({ method: 'GET', credentials: 'include' })
      );
      expect(avatarSrc.value).toBe('blob:mock/1');
      expect(createdBlobUrls).toHaveLength(1);
    });

    it('revokes the previous blob URL when a new one is created', async () => {
      global.fetch.mockResolvedValue(makeFetchResponse({ ok: true }));
      const { loadAvatar, avatarSrc } = useUserInfo();

      await loadAvatar();
      const first = avatarSrc.value;
      await loadAvatar();

      expect(revokedBlobUrls).toContain(first);
      expect(avatarSrc.value).not.toBe(first);
    });

    it('clears avatarSrc when the fetch returns non-ok', async () => {
      global.fetch.mockResolvedValue(makeFetchResponse({ ok: false, status: 500 }));
      const { loadAvatar, avatarSrc } = useUserInfo();

      await loadAvatar();

      expect(avatarSrc.value).toBe('');
    });

    it('retries once after a successful token refresh on 401', async () => {
      global.fetch
        .mockResolvedValueOnce(makeFetchResponse({ ok: false, status: 401 }))
        .mockResolvedValueOnce(makeFetchResponse({ ok: true }));
      mockRefreshToken.mockResolvedValue(true);

      const { loadAvatar, avatarSrc } = useUserInfo();
      await loadAvatar();

      expect(mockRefreshToken).toHaveBeenCalledTimes(1);
      expect(global.fetch).toHaveBeenCalledTimes(2);
      expect(avatarSrc.value).toBe('blob:mock/1');
    });

    it('calls handleTokenExpired and clears avatar when refresh fails', async () => {
      global.fetch.mockResolvedValue(makeFetchResponse({ ok: false, status: 401 }));
      mockRefreshToken.mockResolvedValue(false);

      const { loadAvatar, avatarSrc } = useUserInfo();
      await loadAvatar();

      expect(mockHandleTokenExpired).toHaveBeenCalledTimes(1);
      expect(avatarSrc.value).toBe('');
      // Only the first fetch should have happened — no retry.
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it('clears avatar when fetch throws', async () => {
      global.fetch.mockRejectedValue(new Error('network down'));
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { loadAvatar, avatarSrc } = useUserInfo();
      await loadAvatar();

      expect(avatarSrc.value).toBe('');
      errorSpy.mockRestore();
    });
  });

  describe('clearUserProfile', () => {
    it('resets profile, isLoaded, isLoading, and revokes the blob URL', async () => {
      global.fetch.mockResolvedValue(makeFetchResponse({ ok: true }));
      mockApiCallWithAutoRefresh.mockResolvedValue({
        profile: { name: 'Fresh', information_id: 'F-1' },
      });

      const { loadUserProfile, clearUserProfile, profile, isLoaded, avatarSrc } = useUserInfo();
      await loadUserProfile();
      const createdUrl = avatarSrc.value;

      clearUserProfile();

      expect(profile.value).toEqual({ name: '', information_id: '' });
      expect(isLoaded.value).toBe(false);
      expect(avatarSrc.value).toBe('');
      expect(revokedBlobUrls).toContain(createdUrl);
    });
  });
});
