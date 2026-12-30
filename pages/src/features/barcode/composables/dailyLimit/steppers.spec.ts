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

  describe('incrementDailyLimit', () => {
    it('optimistically moves 0 -> 1 and schedules an update with the new value', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];

      wrapper.vm.incrementDailyLimit(barcode, barcodes);

      // Optimistic mutation happens synchronously.
      expect(barcode.daily_usage_limit).toBe(1);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 1);
    });

    it('increments a non-zero limit by one', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];
      barcode.daily_usage_limit = 4;

      wrapper.vm.incrementDailyLimit(barcode, barcodes);

      expect(barcode.daily_usage_limit).toBe(5);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 5);
    });
  });

  describe('decrementDailyLimit', () => {
    it('floors the optimistic value at 0', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];

      wrapper.vm.decrementDailyLimit(barcode, barcodes);

      expect(barcode.daily_usage_limit).toBe(0);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 0);
    });

    it('decrements a non-zero limit by one', async () => {
      const wrapper = mountHarness(apiUpdate, showMessage);
      const barcodes = makeBarcodesRef();
      const barcode = barcodes.value[0];
      barcode.daily_usage_limit = 3;

      wrapper.vm.decrementDailyLimit(barcode, barcodes);

      expect(barcode.daily_usage_limit).toBe(2);

      vi.advanceTimersByTime(1000);
      await settle();

      expect(apiUpdate).toHaveBeenCalledWith('u1', 2);
    });
  });
});
