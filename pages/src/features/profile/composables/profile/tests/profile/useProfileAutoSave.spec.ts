import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

// useAutoSave registers onUnmounted; neutralize it so calling the composable
// outside a component setup() does not emit a lifecycle warning. useAutoSave
// itself stays REAL.
vi.mock('vue', async () => {
  const actual = await vi.importActual<typeof import('vue')>('vue');
  return {
    ...actual,
    onUnmounted: vi.fn(),
  };
});

const { mockUpdateUserProfile, mockFileToBase64 } = vi.hoisted(() => ({
  mockUpdateUserProfile: vi.fn(),
  mockFileToBase64: vi.fn(),
}));

vi.mock('@profile', () => ({
  updateUserProfile: (...args: unknown[]) => mockUpdateUserProfile(...args),
}));

vi.mock('@profile/utils/image/imageUtils', () => ({
  fileToBase64: (...args: unknown[]) => mockFileToBase64(...args),
}));

import { useProfileAutoSave } from '@profile/composables/profile/services/useProfileAutoSave';

function buildDeps(overrides: Record<string, any> = {}) {
  const formData = ref({ name: 'Alice', information_id: 'ID-1' }) as any;
  const avatarFile = ref<File | null>(null);
  const originalData = ref({ name: 'Alice', information_id: 'ID-1' });
  return { formData, avatarFile, originalData, ...overrides };
}

/**
 * Drive a full debounced auto-save cycle: trigger, advance past the 1500ms
 * debounce, and flush the async save handler.
 */
async function runCycle(triggerAutoSave: () => void) {
  triggerAutoSave();
  await vi.advanceTimersByTimeAsync(1500);
  await vi.runAllTimersAsync();
}

describe('useProfileAutoSave', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('exposes triggerAutoSave and status helpers', () => {
    const result = useProfileAutoSave(buildDeps());
    expect(typeof result.triggerAutoSave).toBe('function');
    expect(typeof result.getAutoSaveStatusText).toBe('function');
    expect(result.autoSaveStatus.value).toEqual({ show: false, type: 'info', message: '' });
  });

  it('skips the API call when no text change and no avatar (skipped result)', async () => {
    const deps = buildDeps(); // formData equals originalData
    const { triggerAutoSave, autoSaveStatus } = useProfileAutoSave(deps);

    await runCycle(triggerAutoSave);

    expect(mockUpdateUserProfile).not.toHaveBeenCalled();
    // skipped saves stay silent (no toast)
    expect(autoSaveStatus.value.show).toBe(false);
  });

  it('calls updateUserProfile when text changed and updates originalData on success', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: true });
    const deps = buildDeps();
    deps.formData.value = { name: 'Bob', information_id: 'ID-2' };
    const { triggerAutoSave } = useProfileAutoSave(deps);

    await runCycle(triggerAutoSave);

    expect(mockUpdateUserProfile).toHaveBeenCalledWith({ name: 'Bob', information_id: 'ID-2' });
    expect(deps.originalData.value).toEqual({ name: 'Bob', information_id: 'ID-2' });
  });

  it('includes base64 in the payload, clears avatarFile on success when an avatar is present', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: true });
    mockFileToBase64.mockResolvedValueOnce('BASE64DATA');
    const file = new File(['x'], 'avatar.png', { type: 'image/png' });
    const deps = buildDeps({ avatarFile: ref<File | null>(file) }); // text unchanged, avatar present
    const { triggerAutoSave } = useProfileAutoSave(deps);

    await runCycle(triggerAutoSave);

    expect(mockFileToBase64).toHaveBeenCalledWith(file);
    expect(mockUpdateUserProfile).toHaveBeenCalledWith({
      name: 'Alice',
      information_id: 'ID-1',
      user_profile_img_base64: 'BASE64DATA',
    });
    expect(deps.avatarFile.value).toBeNull();
  });

  it('surfaces a failure via an error toast when response.success is false', async () => {
    mockUpdateUserProfile.mockResolvedValueOnce({ success: false, message: 'Auto-save failed' });
    const deps = buildDeps();
    deps.formData.value = { name: 'Bob', information_id: 'ID-2' };
    const { triggerAutoSave, autoSaveStatus } = useProfileAutoSave(deps);

    await runCycle(triggerAutoSave);

    expect(mockUpdateUserProfile).toHaveBeenCalled();
    // originalData NOT updated on failure
    expect(deps.originalData.value).toEqual({ name: 'Alice', information_id: 'ID-1' });
    expect(autoSaveStatus.value.type).toBe('error');
    expect(autoSaveStatus.value.message).toBe('Auto-save failed');
  });
});
