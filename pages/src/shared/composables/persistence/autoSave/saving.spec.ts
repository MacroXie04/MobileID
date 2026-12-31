import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { useAutoSave } from '@shared/composables/persistence/services/useAutoSave';

vi.mock('vue', async () => {
  const actual = await vi.importActual('vue');
  return {
    ...actual,
    onUnmounted: vi.fn(),
  };
});

describe('useAutoSave', () => {
  let saveFn;

  beforeEach(() => {
    vi.useFakeTimers();
    saveFn = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('initial state', () => {
    it('should have correct default state', () => {
      const { autoSaving, lastSaved, hasChanges, autoSaveStatus } = useAutoSave(saveFn);
      expect(autoSaving.value).toBe(false);
      expect(lastSaved.value).toBe(false);
      expect(hasChanges.value).toBe(false);
      expect(autoSaveStatus.value).toEqual({ show: false, type: 'info', message: '' });
    });
  });

  describe('triggerAutoSave', () => {
    it('should set hasChanges and call save after debounce', async () => {
      saveFn.mockResolvedValue({ success: true });
      const { triggerAutoSave, hasChanges } = useAutoSave(saveFn, { debounceMs: 500 });

      triggerAutoSave();
      expect(hasChanges.value).toBe(true);
      expect(saveFn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(500);
      await vi.runAllTimersAsync();

      expect(saveFn).toHaveBeenCalledOnce();
    });

    it('should debounce rapid calls', async () => {
      saveFn.mockResolvedValue({ success: true });
      const { triggerAutoSave } = useAutoSave(saveFn, { debounceMs: 500 });

      triggerAutoSave();
      vi.advanceTimersByTime(200);
      triggerAutoSave();
      vi.advanceTimersByTime(200);
      triggerAutoSave();
      vi.advanceTimersByTime(500);
      await vi.runAllTimersAsync();

      expect(saveFn).toHaveBeenCalledOnce();
    });
  });

  describe('performAutoSave', () => {
    it('should show success toast on successful save', async () => {
      saveFn.mockResolvedValue({ success: true, message: 'Saved!' });
      const { performAutoSave, markChanged, autoSaveStatus, hasChanges, lastSaved } =
        useAutoSave(saveFn);

      markChanged();
      await performAutoSave();

      expect(hasChanges.value).toBe(false);
      expect(lastSaved.value).toBe(true);
      expect(autoSaveStatus.value.show).toBe(true);
      expect(autoSaveStatus.value.type).toBe('success');
      expect(autoSaveStatus.value.message).toBe('Saved!');
    });

    it('should show error toast on failed save', async () => {
      saveFn.mockResolvedValue({ success: false, message: 'Failed to save' });
      const { performAutoSave, markChanged, autoSaveStatus } = useAutoSave(saveFn);

      markChanged();
      await performAutoSave();

      expect(autoSaveStatus.value.show).toBe(true);
      expect(autoSaveStatus.value.type).toBe('error');
      expect(autoSaveStatus.value.message).toBe('Failed to save');
    });

    it('should show error toast on exception', async () => {
      saveFn.mockRejectedValue(new Error('Network error'));
      const { performAutoSave, markChanged, autoSaveStatus } = useAutoSave(saveFn);

      markChanged();
      await performAutoSave();

      expect(autoSaveStatus.value.type).toBe('error');
      expect(autoSaveStatus.value.message).toBe('Network error');
    });

    it('should not call save when there are no changes', async () => {
      const { performAutoSave } = useAutoSave(saveFn);
      await performAutoSave();
      expect(saveFn).not.toHaveBeenCalled();
    });

    it('should handle skipped saves silently', async () => {
      saveFn.mockResolvedValue({ skipped: true });
      const { performAutoSave, markChanged, hasChanges, autoSaveStatus } = useAutoSave(saveFn);

      markChanged();
      await performAutoSave();

      expect(hasChanges.value).toBe(false);
      expect(autoSaveStatus.value.show).toBe(false);
    });

    it('should not call save concurrently when already saving', async () => {
      let resolveFirst;
      saveFn.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      );

      const { performAutoSave, markChanged, autoSaving } = useAutoSave(saveFn);

      markChanged();
      const firstSave = performAutoSave();
      expect(autoSaving.value).toBe(true);

      // Second call while saving should return early without calling saveFn again
      markChanged();
      performAutoSave();
      expect(saveFn).toHaveBeenCalledTimes(1);

      resolveFirst({ success: true });
      await firstSave;
    });

    it('should skip queued save when no changes remain after save completes', async () => {
      let resolveFirst;
      saveFn.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      );

      const { performAutoSave, markChanged } = useAutoSave(saveFn, { debounceMs: 100 });

      markChanged();
      const firstSave = performAutoSave();

      // Call performAutoSave again while in progress — sets queuedSave
      markChanged();
      performAutoSave();

      // First save succeeds and clears hasChanges
      resolveFirst({ success: true });
      await firstSave;

      // queuedSave was true but hasChanges became false from the success handler
      // so no re-save should be triggered
      vi.advanceTimersByTime(200);
      await vi.runAllTimersAsync();

      expect(saveFn).toHaveBeenCalledTimes(1);
    });
  });
});
