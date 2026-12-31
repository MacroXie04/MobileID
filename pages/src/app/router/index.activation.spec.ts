import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockGetUserInfo,
  mockIsUserInfoStale,
  mockRefreshToken,
  mockSetApiError,
  mockSetUserInfo,
  mockUserInfo,
} = vi.hoisted(() => ({
  mockGetUserInfo: vi.fn(),
  mockIsUserInfoStale: vi.fn(),
  mockRefreshToken: vi.fn(),
  mockSetApiError: vi.fn(),
  mockSetUserInfo: vi.fn(),
  mockUserInfo: vi.fn(),
}));

vi.mock('@auth', () => ({
  userInfo: (...args: unknown[]) => mockUserInfo(...args),
  refreshToken: (...args: unknown[]) => mockRefreshToken(...args),
  getUserInfo: () => mockGetUserInfo(),
  setUserInfo: (info: unknown) => mockSetUserInfo(info),
  isUserInfoStale: () => mockIsUserInfoStale(),
  setApiError: (msg: unknown) => mockSetApiError(msg),
}));

vi.mock('@auth/views/login/LoginView.vue', () => ({ default: {} }));

vi.mock('@auth/views/register/RegisterView.vue', () => ({ default: {} }));

vi.mock('@auth/views/privacy/PrivacyView.vue', () => ({ default: {} }));

vi.mock('@auth/views/pending/PendingActivationView.vue', () => ({ default: {} }));

vi.mock('@home/views/HomeView.vue', () => ({ default: {} }));

vi.mock('@dashboard/views/view/MobileIDDashboardView.vue', () => ({ default: {} }));

let registeredGuard = null;

vi.mock('vue-router', () => ({
  createRouter: ({ routes }) => ({
    routes,
    beforeEach(fn) {
      registeredGuard = fn;
    },
  }),
  createWebHistory: () => ({}),
}));

async function loadRouter() {
  registeredGuard = null;
  vi.resetModules();
  await import('@app/router/index');
  return registeredGuard;
}

function makeTo(overrides = {}) {
  return {
    fullPath: '/home',
    name: 'home',
    meta: { requiresAuth: true, requiresActivation: true },
    ...overrides,
  };
}

describe('router beforeEach guard', () => {
  let guard;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockGetUserInfo.mockReturnValue(null);
    mockIsUserInfoStale.mockReturnValue(false);
    guard = await loadRouter();
  });

  it('redirects non-activated users to pending page for activation-required routes', async () => {
    mockUserInfo.mockResolvedValue({ is_activated: false });
    const next = vi.fn();

    await guard(makeTo(), {}, next);

    expect(next).toHaveBeenCalledWith({ name: 'pending-activation' });
  });

  it('does not redirect non-activated users on routes without requiresActivation', async () => {
    mockUserInfo.mockResolvedValue({ is_activated: false });
    const next = vi.fn();

    await guard(
      makeTo({
        name: 'pending-activation',
        meta: { requiresAuth: true, feature: 'auth' },
        fullPath: '/pending',
      }),
      {},
      next
    );

    expect(next).toHaveBeenCalledWith();
  });

  it('redirects activated users away from the pending page', async () => {
    mockUserInfo.mockResolvedValue({ is_activated: true });
    const next = vi.fn();

    await guard(
      makeTo({
        name: 'pending-activation',
        meta: { requiresAuth: true, feature: 'auth' },
        fullPath: '/pending',
      }),
      {},
      next
    );

    expect(next).toHaveBeenCalledWith({ path: '/' });
  });

  it('reports API offline and redirects protected routes to login when guard throws', async () => {
    mockUserInfo.mockRejectedValue(new Error('network down'));
    const to = makeTo({ fullPath: '/dashboard' });
    const next = vi.fn();

    await guard(to, {}, next);

    expect(mockSetApiError).toHaveBeenCalledWith('API server is offline');
    expect(next).toHaveBeenCalledWith({
      path: '/login',
      query: { redirect: '/dashboard' },
    });
  });

  it('does not persist userInfo when fetch returns falsy after refresh', async () => {
    mockUserInfo.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    mockRefreshToken.mockResolvedValue(true);
    const next = vi.fn();

    await guard(makeTo(), {}, next);

    expect(mockSetUserInfo).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith({
      path: '/login',
      query: { redirect: '/home' },
    });
  });
});
