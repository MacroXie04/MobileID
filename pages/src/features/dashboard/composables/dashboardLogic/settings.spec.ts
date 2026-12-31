import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { useDashboardLogic } from '@dashboard/composables/facades/useDashboardLogic';

const mockRouterReplace = vi.fn(() => Promise.resolve());

let mockRoute = { query: {} as Record<string, unknown> };

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: (arg: unknown) => mockRouterReplace(arg) }),
  useRoute: () => mockRoute,
}));

const {
  mockApiGetBarcodeDashboard,
  mockApiUpdateBarcodeSettings,
  mockApiDeleteBarcode,
  mockApiUpdateBarcodeShare,
  mockApiUpdateBarcodeDailyLimit,
} = vi.hoisted(() => ({
  mockApiGetBarcodeDashboard: vi.fn(),
  mockApiUpdateBarcodeSettings: vi.fn(),
  mockApiDeleteBarcode: vi.fn(),
  mockApiUpdateBarcodeShare: vi.fn(),
  mockApiUpdateBarcodeDailyLimit: vi.fn(),
}));

vi.mock('@barcode', () => ({
  useBarcodeApi: () => ({
    apiGetBarcodeDashboard: mockApiGetBarcodeDashboard,
    apiUpdateBarcodeSettings: mockApiUpdateBarcodeSettings,
    apiDeleteBarcode: mockApiDeleteBarcode,
    apiUpdateBarcodeShare: mockApiUpdateBarcodeShare,
    apiUpdateBarcodeDailyLimit: mockApiUpdateBarcodeDailyLimit,
  }),
  // Inert daily-limit composable so the logic composable can construct.
  useDailyLimit: () => ({
    updatingLimit: { value: {} },
    updateDailyLimit: vi.fn(),
    incrementDailyLimit: vi.fn(),
    decrementDailyLimit: vi.fn(),
    toggleUnlimitedSwitch: vi.fn(),
    applyLimitPreset: vi.fn(),
  }),
}));

type DashboardLogic = ReturnType<typeof useDashboardLogic>;

function mountLogic(): { logic: DashboardLogic; wrapper: ReturnType<typeof mount> } {
  let captured: DashboardLogic;
  const Harness = defineComponent({
    setup(_props, { expose }) {
      captured = useDashboardLogic();
      expose({ logic: captured });
      return () => null;
    },
  });
  const wrapper = mount(Harness);
  // @ts-expect-error captured is assigned synchronously inside setup
  return { logic: captured, wrapper };
}

function dashboardPayload(overrides: Record<string, unknown> = {}) {
  return {
    settings: {
      associate_user_profile_with_barcode: 1,
      scanner_detection_enabled: 0,
      prefer_front_camera: false,
      barcode: 'x',
      barcode_choices: [
        { id: 'x', barcode: '11112222', barcode_type: 'DynamicBarcode' },
        { id: 'y', barcode: '99998888', barcode_type: 'Others' },
      ],
    },
    pull_settings: { pull_setting: 'Enable', gender_setting: 'Male' },
    barcodes: [
      {
        barcode_uuid: 'x',
        barcode: '11112222',
        barcode_type: 'DynamicBarcode',
        is_owned_by_current_user: true,
        share_with_others: false,
      },
      {
        barcode_uuid: 'y',
        barcode: '99998888',
        barcode_type: 'Others',
        is_owned_by_current_user: false,
        share_with_others: false,
      },
    ],
    ...overrides,
  };
}

async function flushAsync() {
  for (let i = 0; i < 5; i += 1) {
    await Promise.resolve();
    await nextTick();
  }
}

describe('useDashboardLogic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRoute = { query: {} };
    // Default: dashboard load resolves with no usable data so onMounted's
    // loadDashboard() does not blow up. Individual tests override as needed.
    mockApiGetBarcodeDashboard.mockResolvedValue({ settings: {}, barcodes: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('toggleShare', () => {
    it('optimistically updates share_with_others from the server echo', async () => {
      mockApiGetBarcodeDashboard.mockResolvedValue(dashboardPayload());
      mockApiUpdateBarcodeShare.mockResolvedValue({
        status: 'success',
        barcode: { share_with_others: true },
      });
      const { logic } = mountLogic();
      await flushAsync();

      const owned = logic.barcodes.value.find((b) => b.barcode_uuid === 'x');
      await logic.toggleShare(owned);

      expect(mockApiUpdateBarcodeShare).toHaveBeenCalledWith('x', true);
      const updated = logic.barcodes.value.find((b) => b.barcode_uuid === 'x');
      expect(updated.share_with_others).toBe(true);
      expect(logic.message.value).toBe('Sharing enabled');
    });

    it('does nothing for a barcode not owned by the current user', async () => {
      mockApiGetBarcodeDashboard.mockResolvedValue(dashboardPayload());
      const { logic } = mountLogic();
      await flushAsync();

      await logic.toggleShare({ barcode_uuid: 'y', is_owned_by_current_user: false });

      expect(mockApiUpdateBarcodeShare).not.toHaveBeenCalled();
    });
  });

  describe('onSettingChange debounce', () => {
    it('calls apiUpdateBarcodeSettings once after 800ms despite rapid calls', async () => {
      vi.useFakeTimers();
      mockApiGetBarcodeDashboard.mockResolvedValue({ settings: {}, barcodes: [] });
      mockApiUpdateBarcodeSettings.mockResolvedValue({ status: 'success' });

      const { logic } = mountLogic();
      // Let onMounted's loadDashboard settle without advancing the debounce.
      await vi.advanceTimersByTimeAsync(0);
      mockApiUpdateBarcodeSettings.mockClear();

      logic.onSettingChange();
      vi.advanceTimersByTime(300);
      logic.onSettingChange();
      vi.advanceTimersByTime(300);
      logic.onSettingChange();

      expect(mockApiUpdateBarcodeSettings).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(800);

      expect(mockApiUpdateBarcodeSettings).toHaveBeenCalledTimes(1);
    });
  });
});
