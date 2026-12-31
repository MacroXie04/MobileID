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

  describe('tabs', () => {
    it('defaults activeTab to "Overview"', async () => {
      const { logic } = mountLogic();
      await nextTick();
      expect(logic.activeTab.value).toBe('Overview');
    });

    it('reads route.query.tab from the allow-list on mount', async () => {
      mockRoute = { query: { tab: 'Devices' } };
      const { logic } = mountLogic();
      await nextTick();
      expect(logic.activeTab.value).toBe('Devices');
    });

    it('ignores an invalid route.query.tab and stays on "Overview"', async () => {
      mockRoute = { query: { tab: 'NotARealTab' } };
      const { logic } = mountLogic();
      await nextTick();
      expect(logic.activeTab.value).toBe('Overview');
    });

    it('replaces the router query when activeTab changes', async () => {
      mockRoute = { query: { foo: 'bar' } };
      const { logic } = mountLogic();
      await nextTick();
      mockRouterReplace.mockClear();

      logic.activeTab.value = 'Barcodes';
      await nextTick();

      expect(mockRouterReplace).toHaveBeenCalledWith({
        query: { foo: 'bar', tab: 'Barcodes' },
      });
    });

    it('setTab sets activeTab and goToAddTab selects the Add tab', async () => {
      const { logic } = mountLogic();
      await nextTick();

      logic.setTab('Profile');
      expect(logic.activeTab.value).toBe('Profile');

      logic.goToAddTab();
      expect(logic.activeTab.value).toBe('Add');
    });
  });

  describe('loadDashboard', () => {
    it('coerces settings booleans, populates choices/barcodes and maps pull settings', async () => {
      mockApiGetBarcodeDashboard.mockResolvedValue(dashboardPayload());
      const { logic } = mountLogic();
      // onMounted runs loadDashboard; flush its awaited microtasks.
      await flushAsync();

      expect(logic.settings.value.associate_user_profile_with_barcode).toBe(true);
      expect(logic.settings.value.scanner_detection_enabled).toBe(false);
      expect(logic.settings.value.prefer_front_camera).toBe(false);
      expect(logic.settings.value.barcode).toBe('x');

      expect(logic.barcodeChoices.value).toHaveLength(2);
      expect(logic.barcodes.value).toHaveLength(2);

      expect(logic.pullSettings.value.pull_setting).toBe('Enable');
      expect(logic.pullSettings.value.gender_setting).toBe('Male');

      expect(logic.loading.value).toBe(false);
    });

    it('shows a danger message when the dashboard request rejects', async () => {
      mockApiGetBarcodeDashboard.mockRejectedValue({ message: 'boom' });
      const { logic } = mountLogic();
      await flushAsync();

      expect(logic.message.value).toContain('Failed to load dashboard');
      expect(logic.messageType.value).toBe('danger');
      expect(logic.loading.value).toBe(false);
    });
  });
});
