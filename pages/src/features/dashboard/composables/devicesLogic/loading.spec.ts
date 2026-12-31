import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { useDevicesLogic } from '@dashboard/composables/facades/useDevicesLogic';

const { mockApiCall } = vi.hoisted(() => ({
  mockApiCall: vi.fn(),
}));

vi.mock('@auth', () => ({
  useAuthenticatedRequest: () => ({
    apiCallWithAutoRefresh: mockApiCall,
  }),
}));

function mountLogic() {
  let logic;
  const Harness = defineComponent({
    setup() {
      logic = useDevicesLogic();
      return () => null;
    },
  });
  const wrapper = mount(Harness);
  return { wrapper, logic };
}

const sampleDevices = [
  {
    id: 1,
    is_current: true,
    device_type: 'mobile',
    device_name: 'A',
    created_at: '2026-01-01T00:00:00Z',
    expires_at: '2026-12-31T00:00:00Z',
  },
  {
    id: 2,
    is_current: false,
    device_type: 'desktop',
    device_name: 'B',
    created_at: '2026-01-02T00:00:00Z',
    expires_at: '2026-12-31T00:00:00Z',
  },
];

describe('useDevicesLogic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('fetchDevices via onMounted', () => {
    it('fetches devices with GET /authn/devices/ on mount and populates devices', async () => {
      mockApiCall.mockResolvedValue({ devices: sampleDevices });

      const { logic } = mountLogic();
      // Allow the onMounted async fetch to settle.
      await nextTick();
      await nextTick();

      expect(mockApiCall).toHaveBeenCalledWith('/authn/devices/', { method: 'GET' });
      expect(logic.devices.value).toEqual(sampleDevices);
      expect(logic.loading.value).toBe(false);
      expect(logic.error.value).toBeNull();
    });

    it('defaults devices to [] when response object has no devices array', async () => {
      mockApiCall.mockResolvedValue({ count: 0 });

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.devices.value).toEqual([]);
      expect(logic.error.value).toBeNull();
    });

    it('defaults devices to [] when response is null', async () => {
      mockApiCall.mockResolvedValue(null);

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.devices.value).toEqual([]);
    });

    it('defaults devices to [] when response is undefined', async () => {
      mockApiCall.mockResolvedValue(undefined);

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.devices.value).toEqual([]);
    });

    it('sets error from err.message and clears devices when the request throws', async () => {
      mockApiCall.mockRejectedValue(new Error('boom'));

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.error.value).toBe('boom');
      expect(logic.devices.value).toEqual([]);
      expect(logic.loading.value).toBe(false);
    });

    it('falls back to a generic error message when the thrown error has no message', async () => {
      mockApiCall.mockRejectedValue({});

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.error.value).toBe('Failed to load devices');
      expect(logic.devices.value).toEqual([]);
    });

    it('toggles loading true during the in-flight fetch and false after', async () => {
      let release;
      mockApiCall.mockImplementation(
        () =>
          new Promise((resolve) => {
            release = resolve;
          })
      );

      const { logic } = mountLogic();
      await nextTick();
      expect(logic.loading.value).toBe(true);

      release({ devices: sampleDevices });
      await nextTick();
      await nextTick();
      expect(logic.loading.value).toBe(false);
    });
  });

  describe('computed properties', () => {
    it('currentDevice is the is_current device, otherDevices are the rest', async () => {
      mockApiCall.mockResolvedValue({ devices: sampleDevices });

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.currentDevice.value).toEqual(sampleDevices[0]);
      expect(logic.otherDevices.value).toEqual([sampleDevices[1]]);
      expect(logic.hasOtherDevices.value).toBe(true);
      expect(logic.deviceCount.value).toBe(2);
    });

    it('currentDevice is null when no device is current', async () => {
      mockApiCall.mockResolvedValue({
        devices: [{ ...sampleDevices[1] }],
      });

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.currentDevice.value).toBeNull();
      expect(logic.hasOtherDevices.value).toBe(true);
      expect(logic.deviceCount.value).toBe(1);
    });

    it('hasOtherDevices is false and deviceCount 0 with an empty list', async () => {
      mockApiCall.mockResolvedValue({ devices: [] });

      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      expect(logic.otherDevices.value).toEqual([]);
      expect(logic.hasOtherDevices.value).toBe(false);
      expect(logic.deviceCount.value).toBe(0);
    });
  });
});
