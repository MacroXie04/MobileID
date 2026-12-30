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

  describe('forceSave', () => {
    it('should save immediately without debouncing', async () => {
      saveFn.mockResolvedValue({ success: true });
      const { forceSave, markChanged } = useAutoSave(saveFn, { debounceMs: 5000 });

      markChanged();
      await forceSave();

      expect(saveFn).toHaveBeenCalledOnce();
    });

    it('should cancel pending debounced save', async () => {
      saveFn.mockResolvedValue({ success: true });
      const { triggerAutoSave, forceSave } = useAutoSave(saveFn, { debounceMs: 5000 });

      triggerAutoSave();
      await forceSave();
      vi.advanceTimersByTime(5000);

      expect(saveFn).toHaveBeenCalledOnce();
    });
  });

  describe('showToast / hideToast', () => {
    it('should auto-hide success toast after duration', async () => {
      const { showToast, autoSaveStatus } = useAutoSave(saveFn, { successToastDuration: 1000 });

      showToast('success', 'Saved');
      expect(autoSaveStatus.value.show).toBe(true);

      vi.advanceTimersByTime(1000);
      expect(autoSaveStatus.value.show).toBe(false);
    });

    it('should auto-hide error toast after error duration', async () => {
      const { showToast, autoSaveStatus } = useAutoSave(saveFn, { errorToastDuration: 2000 });

      showToast('error', 'Failed');
      expect(autoSaveStatus.value.show).toBe(true);

      vi.advanceTimersByTime(2000);
      expect(autoSaveStatus.value.show).toBe(false);
    });

    it('should hide toast manually', () => {
      const { showToast, hideToast, autoSaveStatus } = useAutoSave(saveFn);

      showToast('info', 'Test');
      expect(autoSaveStatus.value.show).toBe(true);

      hideToast();
      expect(autoSaveStatus.value.show).toBe(false);
    });
  });

  describe('getStatusText', () => {
    it('should return "Auto-save enabled" when idle', () => {
      const { getStatusText } = useAutoSave(saveFn);
      expect(getStatusText()).toBe('Auto-save enabled');
    });

    it('should indicate changes detected', () => {
      const { getStatusText, markChanged } = useAutoSave(saveFn);
      markChanged();
      expect(getStatusText()).toBe('Changes detected - auto-saving soon...');
    });

    it('should show last saved time after save', async () => {
      saveFn.mockResolvedValue({ success: true });
      const { getStatusText, performAutoSave, markChanged } = useAutoSave(saveFn);
      markChanged();
      await performAutoSave();
      expect(getStatusText()).toContain('Last saved:');
    });
  });

  describe('reset', () => {
    it('should reset all state', async () => {
      saveFn.mockResolvedValue({ success: true });
      const { reset, markChanged, performAutoSave, hasChanges, lastSaved, autoSaveStatus } =
        useAutoSave(saveFn);

      markChanged();
      await performAutoSave();
      reset();

      expect(hasChanges.value).toBe(false);
      expect(lastSaved.value).toBe(false);
      expect(autoSaveStatus.value.show).toBe(false);
    });
  });
});
