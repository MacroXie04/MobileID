import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useProfileSubmit } from '@profile/composables/profile/services/useProfileSubmit';

const { mockUpdateUserProfile, mockClearUserInfo, mockFileToBase64, mockLoggerError } = vi.hoisted(
  () => ({
    mockUpdateUserProfile: vi.fn(),
    mockClearUserInfo: vi.fn(),
    mockFileToBase64: vi.fn(),
    mockLoggerError: vi.fn(),
  })
);

vi.mock('@profile', () => ({
  updateUserProfile: (...args: unknown[]) => mockUpdateUserProfile(...args),
}));

vi.mock('@auth', () => ({
  clearUserInfo: () => mockClearUserInfo(),
}));

vi.mock('@profile/utils/image/imageUtils', () => ({
  fileToBase64: (...args: unknown[]) => mockFileToBase64(...args),
}));

vi.mock('@shared/utils/services/logger', () => ({
  logger: {
    error: (...args: unknown[]) => mockLoggerError(...args),
  },
}));

function buildDeps(overrides: Record<string, any> = {}) {
  const formData = ref({ name: 'Alice', information_id: 'ID-1' }) as any;
  const avatarFile = ref<File | null>(null);
  const errors = ref({}) as any;
  const successMessage = ref('');
  const originalData = ref({ name: 'Old', information_id: 'OLD-ID' });
  const loading = ref(false);
  const router = { push: vi.fn() } as any;

  return {
    formData,
    avatarFile,
    errors,
    successMessage,
    originalData,
    loading,
    router,
    redirectOnSubmit: false,
    redirectPath: '/profile',
    ...overrides,
  };
}

describe('useProfileSubmit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('early-returns when loading is already true (no API call)', async () => {
    const deps = buildDeps({ loading: ref(true) });
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(mockUpdateUserProfile).not.toHaveBeenCalled();
    // loading stays true since the guard returns before the finally block.
    expect(deps.loading.value).toBe(true);
  });

  it('on success sets successMessage, updates originalData, and calls clearUserInfo', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: true });
    const deps = buildDeps();
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(mockUpdateUserProfile).toHaveBeenCalledWith({ name: 'Alice', information_id: 'ID-1' });
    expect(deps.successMessage.value).toBe('Profile updated successfully!');
    expect(deps.originalData.value).toEqual({ name: 'Alice', information_id: 'ID-1' });
    expect(mockClearUserInfo).toHaveBeenCalledTimes(1);
    expect(deps.loading.value).toBe(false);
  });

  it('clears errors at the start of submission', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: true });
    const deps = buildDeps({ errors: ref({ name: 'stale error' }) });
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(deps.errors.value.name).toBeUndefined();
  });

  it('redirects via router.push(redirectPath) after 1500ms when redirectOnSubmit is true', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: true });
    const deps = buildDeps({ redirectOnSubmit: true, redirectPath: '/home' });
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(deps.router.push).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1500);
    expect(deps.router.push).toHaveBeenCalledWith('/home');
  });

  it('clears successMessage after 3000ms when redirectOnSubmit is false', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: true });
    const deps = buildDeps({ redirectOnSubmit: false });
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();
    expect(deps.successMessage.value).toBe('Profile updated successfully!');

    await vi.advanceTimersByTimeAsync(3000);
    expect(deps.successMessage.value).toBe('');
    expect(deps.router.push).not.toHaveBeenCalled();
  });

  it('attaches base64 from fileToBase64 when an avatar file is present', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: true });
    mockFileToBase64.mockResolvedValueOnce('BASE64DATA');
    const file = new File(['x'], 'avatar.png', { type: 'image/png' });
    const deps = buildDeps({ avatarFile: ref<File | null>(file) });
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(mockFileToBase64).toHaveBeenCalledWith(file);
    expect(mockUpdateUserProfile).toHaveBeenCalledWith({
      name: 'Alice',
      information_id: 'ID-1',
      user_profile_img_base64: 'BASE64DATA',
    });
  });
});
