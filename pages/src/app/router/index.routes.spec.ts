import { describe, expect, it, vi } from 'vitest';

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

vi.mock('vue-router', () => ({
  createRouter: ({ routes }) => ({ routes, beforeEach: () => {} }),
  createWebHistory: () => ({}),
}));

describe('router route table', () => {
  it('includes expected named routes', async () => {
    // The route array is defined at module load time; re-import to inspect it.
    vi.resetModules();
    // The `createRouter` mock captures the routes option; import again and
    // read via the side-effect of registering a guard.
    let capturedRoutes = null;
    vi.doMock('vue-router', () => ({
      createRouter: ({ routes }) => {
        capturedRoutes = routes;
        return { beforeEach: () => {} };
      },
      createWebHistory: () => ({}),
    }));

    await import('@app/router/index');

    const names = capturedRoutes.filter((r) => r.name).map((r) => r.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'auth-login',
        'auth-register',
        'privacy',
        'pending-activation',
        'home',
        'dashboard',
      ])
    );

    const catchAll = capturedRoutes.find((r) => r.path === '/:pathMatch(.*)*');
    expect(catchAll).toBeTruthy();
    expect(catchAll.redirect()).toEqual({ path: '/' });
  });
});
