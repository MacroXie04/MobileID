import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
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

describe('useDevicesLogic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getDeviceIcon', () => {
    it('maps known device types to Material icon names', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      expect(logic.getDeviceIcon('mobile')).toBe('smartphone');
      expect(logic.getDeviceIcon('tablet')).toBe('tablet');
      expect(logic.getDeviceIcon('desktop')).toBe('computer');
    });

    it('falls back to "devices" for unknown types', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      expect(logic.getDeviceIcon('unknown')).toBe('devices');
      expect(logic.getDeviceIcon('')).toBe('devices');
    });
  });

  describe('date formatters', () => {
    it('formatRelativeTime returns "Unknown" for a falsy value', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      expect(logic.formatRelativeTime('')).toBe('Unknown');
    });

    it('formatExpirationTime returns "Unknown" for a falsy value', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      expect(logic.formatExpirationTime('')).toBe('Unknown');
    });

    it('formatExpirationTime returns "Expired" for a past timestamp', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      // Build a timestamp clearly in the past relative to now.
      const past = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      expect(logic.formatExpirationTime(past)).toBe('Expired');
    });

    it('formatExpirationTime returns an "Expires in" string for a future timestamp', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      // Build a timestamp clearly in the future relative to now.
      const future = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
      expect(logic.formatExpirationTime(future)).toMatch(/^Expires in /);
    });

    it('formatDateTime returns "Unknown" for a falsy value', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      expect(logic.formatDateTime('')).toBe('Unknown');
    });

    it('formatDateTime returns a non-empty formatted string for a valid date', () => {
      mockApiCall.mockResolvedValue({ devices: [] });
      const { logic } = mountLogic();

      const result = logic.formatDateTime('2026-01-01T12:30:00Z');
      expect(typeof result).toBe('string');
      expect(result).not.toBe('Unknown');
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
