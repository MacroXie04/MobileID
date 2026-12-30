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

  it('maps array field errors to their first element', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({
      success: false,
      errors: { name: ['Name is too short', 'second'] },
    });
    const deps = buildDeps();
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(deps.errors.value.name).toBe('Name is too short');
    expect(deps.successMessage.value).toBe('');
  });

  it('maps string field errors directly', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({
      success: false,
      errors: { information_id: 'Already taken' },
    });
    const deps = buildDeps();
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(deps.errors.value.information_id).toBe('Already taken');
  });

  it('sets errors.general from message when failure has no errors object', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: false, message: 'Server said no' });
    const deps = buildDeps();
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(deps.errors.value.general).toBe('Server said no');
  });

  it('falls back to "Update failed" when failure has no errors and no message', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: false });
    const deps = buildDeps();
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(deps.errors.value.general).toBe('Update failed');
  });

  it('logs and sets a network error on thrown exception, and resets loading in finally', async () => {
    const err = new Error('boom');
    mockUpdateUserProfile.mockRejectedValueOnce(err);
    const deps = buildDeps();
    const { handleSubmit } = useProfileSubmit(deps);

    await handleSubmit();

    expect(mockLoggerError).toHaveBeenCalledWith('Update error:', err);
    expect(deps.errors.value.general).toBe('Network error. Please try again.');
    expect(deps.loading.value).toBe(false);
    expect(mockClearUserInfo).not.toHaveBeenCalled();
  });
});
