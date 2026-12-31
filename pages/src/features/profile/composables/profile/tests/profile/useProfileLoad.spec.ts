import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

// Mock dependencies BEFORE importing the unit under test.
const { mockGetUserProfile, mockLoggerError, mockLoggerDebug } = vi.hoisted(() => ({
  mockGetUserProfile: vi.fn(),
  mockLoggerError: vi.fn(),
  mockLoggerDebug: vi.fn(),
}));

vi.mock('@profile', () => ({
  getUserProfile: (...args: unknown[]) => mockGetUserProfile(...args),
}));

vi.mock('@shared/config/config', () => ({
  baseURL: 'http://test.local',
}));

vi.mock('@shared/utils/services/logger', () => ({
  logger: {
    error: (...args: unknown[]) => mockLoggerError(...args),
    debug: (...args: unknown[]) => mockLoggerDebug(...args),
  },
}));

import { useProfileLoad } from '@profile/composables/profile/services/useProfileLoad';

function buildDeps(overrides: Record<string, any> = {}) {
  const formData = ref({ name: '', information_id: '' }) as any;
  const originalData = ref({ name: '', information_id: '' });
  const avatarPreviewUrl = ref('');
  const errors = ref({}) as any;

  return { formData, originalData, avatarPreviewUrl, errors, ...overrides };
}

describe('useProfileLoad', () => {
  let mockFetch: ReturnType<typeof vi.fn>;
  let mockCreateObjectURL: ReturnType<typeof vi.fn>;
  let mockRevokeObjectURL: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch = vi.fn();
    mockCreateObjectURL = vi.fn(() => 'blob:created-url');
    mockRevokeObjectURL = vi.fn();
    vi.stubGlobal('fetch', mockFetch);
    vi.stubGlobal('URL', {
      createObjectURL: mockCreateObjectURL,
      revokeObjectURL: mockRevokeObjectURL,
    } as any);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('populates formData and originalData on success', async () => {
    mockGetUserProfile.mockResolvedValueOnce({
      success: true,
      data: { name: 'Alice', information_id: 'ID-1', extra: 'kept' },
    });
    mockFetch.mockResolvedValueOnce({ ok: false } as any);
    const deps = buildDeps();
    const { loadProfile } = useProfileLoad(deps);

    await loadProfile();

    expect(deps.formData.value).toEqual({ name: 'Alice', information_id: 'ID-1', extra: 'kept' });
    expect(deps.originalData.value).toEqual({ name: 'Alice', information_id: 'ID-1' });
  });

  it('defaults missing name/information_id to empty strings in originalData', async () => {
    mockGetUserProfile.mockResolvedValueOnce({ success: true, data: {} });
    mockFetch.mockResolvedValueOnce({ ok: false } as any);
    const deps = buildDeps();
    const { loadProfile } = useProfileLoad(deps);

    await loadProfile();

    expect(deps.originalData.value).toEqual({ name: '', information_id: '' });
  });

  it('fetches the avatar from /authn/user_img/ with credentials and assigns a created object URL', async () => {
    mockGetUserProfile.mockResolvedValueOnce({
      success: true,
      data: { name: 'Alice', information_id: 'ID-1' },
    });
    const blob = new Blob(['img']);
    mockFetch.mockResolvedValueOnce({ ok: true, blob: vi.fn().mockResolvedValueOnce(blob) } as any);
    const deps = buildDeps();
    const { loadProfile } = useProfileLoad(deps);

    await loadProfile();

    expect(mockFetch).toHaveBeenCalledWith('http://test.local/authn/user_img/', {
      credentials: 'include',
    });
    expect(mockCreateObjectURL).toHaveBeenCalledWith(blob);
    expect(deps.avatarPreviewUrl.value).toBe('blob:created-url');
    expect(mockRevokeObjectURL).not.toHaveBeenCalled();
  });

  it('revokes a pre-existing avatar preview URL before assigning the new one', async () => {
    mockGetUserProfile.mockResolvedValueOnce({
      success: true,
      data: { name: 'Alice', information_id: 'ID-1' },
    });
    const blob = new Blob(['img']);
    mockFetch.mockResolvedValueOnce({ ok: true, blob: vi.fn().mockResolvedValueOnce(blob) } as any);
    const deps = buildDeps({ avatarPreviewUrl: ref('blob:old-url') });
    const { loadProfile } = useProfileLoad(deps);

    await loadProfile();

    expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:old-url');
    expect(deps.avatarPreviewUrl.value).toBe('blob:created-url');
  });

  it('swallows avatar fetch errors via logger.debug without setting errors.general', async () => {
    mockGetUserProfile.mockResolvedValueOnce({
      success: true,
      data: { name: 'Alice', information_id: 'ID-1' },
    });
    mockFetch.mockRejectedValueOnce(new Error('network down'));
    const deps = buildDeps();
    const { loadProfile } = useProfileLoad(deps);

    await loadProfile();

    expect(mockLoggerDebug).toHaveBeenCalledWith('No avatar found or error loading avatar');
    expect(deps.errors.value.general).toBeUndefined();
    // text fields still populated
    expect(deps.formData.value.name).toBe('Alice');
  });

  it('logs error and sets errors.general when getUserProfile rejects', async () => {
    const err = new Error('boom');
    mockGetUserProfile.mockRejectedValueOnce(err);
    const deps = buildDeps();
    const { loadProfile } = useProfileLoad(deps);

    await loadProfile();

    expect(mockLoggerError).toHaveBeenCalledWith('Failed to load profile:', err);
    expect(deps.errors.value.general).toBe('Failed to load profile data');
  });

  it('does not mutate formData when response.success is false', async () => {
    mockGetUserProfile.mockResolvedValueOnce({ success: false });
    const deps = buildDeps();
    const { loadProfile } = useProfileLoad(deps);

    await loadProfile();

    expect(deps.formData.value).toEqual({ name: '', information_id: '' });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(deps.errors.value.general).toBeUndefined();
  });
});
