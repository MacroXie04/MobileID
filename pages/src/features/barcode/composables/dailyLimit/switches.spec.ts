import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, ref } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { useDailyLimit } from '@barcode/composables/services/useDailyLimit';

function mountHarness(apiUpdate, showMessage) {
  const Harness = defineComponent({
    setup() {
      return useDailyLimit(apiUpdate, showMessage);
    },
    render() {
      return null;
    },
  });
  return mount(Harness);
}

async function settle() {
  await flushPromises();
}

function makeBarcodesRef() {
  return ref([
    {
      barcode_uuid: 'u1',
      is_owned_by_current_user: true,
      daily_usage_limit: 0,
    },
  ]);
}

describe('useDailyLimit', () => {
  let apiUpdate;

  let showMessage;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    apiUpdate = vi.fn().mockResolvedValue({
      status: 'success',
      barcode: { daily_usage_limit: 10, usage_stats: {} },
    });
    showMessage = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('toggleUnlimited', () => {
    it('moves 0 -> 1 and schedules an update', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];

      wrapper.vm.toggleUnlimited(barcode, barcodes);

      expect(barcode.daily_usage_limit).toBe(1);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 1);
    });

    it('moves a non-zero limit back to 0 (unlimited)', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];
      barcode.daily_usage_limit = 5;

      wrapper.vm.toggleUnlimited(barcode, barcodes);

      expect(barcode.daily_usage_limit).toBe(0);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 0);
    });
  });

  describe('toggleUnlimitedSwitch', () => {
    it('sets the limit to 0 when the switch is selected', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];
      barcode.daily_usage_limit = 8;

      wrapper.vm.toggleUnlimitedSwitch(barcode, { target: { selected: true } }, barcodes);

      expect(barcode.daily_usage_limit).toBe(0);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 0);
    });

    it('sets the limit to 1 when deselected from an unlimited (0) state', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];

      wrapper.vm.toggleUnlimitedSwitch(barcode, { target: { selected: false } }, barcodes);

      expect(barcode.daily_usage_limit).toBe(1);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 1);
    });
  });

  describe('applyLimitPreset', () => {
    it('applies a preset value and schedules an update', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];

      wrapper.vm.applyLimitPreset(barcode, 15, barcodes);

      expect(barcode.daily_usage_limit).toBe(15);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 15);
    });
  });

  describe('onUnmounted cleanup', () => {
    it('clears pending debounce timeouts so the API is never called after unmount', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];

      // Schedule a pending update but do NOT advance past the debounce yet.
      await wrapper.vm.updateDailyLimit(barcode, 10, barcodes);

      wrapper.unmount();

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).not.toHaveBeenCalled();
    });
  });
});
