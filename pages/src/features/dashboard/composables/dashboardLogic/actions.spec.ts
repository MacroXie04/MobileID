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

  describe('setActiveBarcode', () => {
    it('is blocked with a message when pull_setting is "Enable"', async () => {
      // payload pull_setting is 'Enable'
      mockApiGetBarcodeDashboard.mockResolvedValue(dashboardPayload());
      const { logic } = mountLogic();
      await flushAsync();
      mockApiUpdateBarcodeSettings.mockClear();

      await logic.setActiveBarcode({ barcode_uuid: 'y', barcode: '99998888' });

      expect(mockApiUpdateBarcodeSettings).not.toHaveBeenCalled();
      expect(logic.message.value).toMatch(/pull setting is enabled/i);
      expect(logic.messageType.value).toBe('danger');
    });

    it('is a no-op when the barcode is already active', async () => {
      mockApiGetBarcodeDashboard.mockResolvedValue(
        dashboardPayload({ pull_settings: { pull_setting: 'Disable', gender_setting: 'Male' } })
      );
      const { logic } = mountLogic();
      await flushAsync();
      mockApiUpdateBarcodeSettings.mockClear();

      // currently active barcode is 'x'
      await logic.setActiveBarcode({ barcode_uuid: 'x', barcode: '11112222' });

      expect(mockApiUpdateBarcodeSettings).not.toHaveBeenCalled();
    });

    it('sets the barcode and triggers a save when allowed and different', async () => {
      mockApiGetBarcodeDashboard.mockResolvedValue(
        dashboardPayload({ pull_settings: { pull_setting: 'Disable', gender_setting: 'Male' } })
      );
      mockApiUpdateBarcodeSettings.mockResolvedValue({ status: 'success' });
      const { logic } = mountLogic();
      await flushAsync();
      mockApiUpdateBarcodeSettings.mockClear();

      await logic.setActiveBarcode({ barcode_uuid: 'y', barcode: '99998888' });

      expect(logic.settings.value.barcode).toBe('y');
      expect(mockApiUpdateBarcodeSettings).toHaveBeenCalledTimes(1);
    });
  });
});
