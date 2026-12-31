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

  describe('revokeDevice', () => {
    it('DELETEs the device endpoint, toggles revoking, then refetches', async () => {
      // Initial mount fetch.
      mockApiCall.mockResolvedValue({ devices: sampleDevices });
      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      // Reset call count after the onMounted fetch.
      mockApiCall.mockClear();

      // First call = the DELETE, second call = the refetch.
      let releaseDelete;
      mockApiCall
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              releaseDelete = resolve;
            })
        )
        .mockResolvedValueOnce({ devices: [sampleDevices[0]] });

      const promise = logic.revokeDevice(2);
      await nextTick();
      expect(logic.revoking.value).toBe(2);

      releaseDelete(null);
      await promise;

      expect(mockApiCall).toHaveBeenNthCalledWith(1, '/authn/devices/2/revoke/', {
        method: 'DELETE',
      });
      // The refetch ran.
      expect(mockApiCall).toHaveBeenNthCalledWith(2, '/authn/devices/', { method: 'GET' });
      expect(mockApiCall).toHaveBeenCalledTimes(2);
      expect(logic.revoking.value).toBeNull();
    });

    it('sets error and resets revoking when the DELETE throws', async () => {
      mockApiCall.mockResolvedValue({ devices: sampleDevices });
      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      mockApiCall.mockClear();
      mockApiCall.mockRejectedValueOnce(new Error('revoke failed'));

      await logic.revokeDevice(2);

      expect(logic.error.value).toBe('revoke failed');
      expect(logic.revoking.value).toBeNull();
      // No refetch happened because the DELETE threw.
      expect(mockApiCall).toHaveBeenCalledTimes(1);
    });
  });

  describe('revokeAllOtherDevices', () => {
    it('DELETEs revoke-all, sets revoking to "all", then refetches', async () => {
      mockApiCall.mockResolvedValue({ devices: sampleDevices });
      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      mockApiCall.mockClear();

      let releaseDelete;
      mockApiCall
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              releaseDelete = resolve;
            })
        )
        .mockResolvedValueOnce({ devices: [sampleDevices[0]] });

      const promise = logic.revokeAllOtherDevices();
      await nextTick();
      expect(logic.revoking.value).toBe('all');

      releaseDelete(null);
      await promise;

      expect(mockApiCall).toHaveBeenNthCalledWith(1, '/authn/devices/revoke-all/', {
        method: 'DELETE',
      });
      expect(mockApiCall).toHaveBeenNthCalledWith(2, '/authn/devices/', { method: 'GET' });
      expect(mockApiCall).toHaveBeenCalledTimes(2);
      expect(logic.revoking.value).toBeNull();
    });

    it('sets error and resets revoking when revoke-all throws', async () => {
      mockApiCall.mockResolvedValue({ devices: sampleDevices });
      const { logic } = mountLogic();
      await nextTick();
      await nextTick();

      mockApiCall.mockClear();
      mockApiCall.mockRejectedValueOnce(new Error('all failed'));

      await logic.revokeAllOtherDevices();

      expect(logic.error.value).toBe('all failed');
      expect(logic.revoking.value).toBeNull();
      expect(mockApiCall).toHaveBeenCalledTimes(1);
    });
  });
});
