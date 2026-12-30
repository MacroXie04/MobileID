import { onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useBarcodeApi, useDailyLimit } from '@barcode';
import type { Barcode } from '@barcode';
import { useDashboardState } from '../dashboard/dashboardState';
import { useDashboardComputed } from '../dashboard/dashboardComputed';
import { useDashboardSettings } from '../dashboard/dashboardSettings';
import { useDashboardBarcodeActions } from '../dashboard/dashboardBarcodeActions';

export function useDashboardLogic() {
  const router = useRouter();
  const route = useRoute();
  const state = useDashboardState();
  const api = useBarcodeApi();
  const computedState = useDashboardComputed(state);
  const settingsActions = useDashboardSettings(state, api, state.showMessage);
  const barcodeActions = useDashboardBarcodeActions(state, api, settingsActions);

  const {
    updatingLimit,
    updateDailyLimit,
    incrementDailyLimit,
    decrementDailyLimit,
    toggleUnlimitedSwitch,
    applyLimitPreset,
  } = useDailyLimit(api.apiUpdateBarcodeDailyLimit, state.showMessage);

  const withBarcodes = {
    updateDailyLimit: (barcode: Barcode, value: number) =>
      updateDailyLimit(barcode, value, state.barcodes),
    incrementDailyLimit: (barcode: Barcode) => incrementDailyLimit(barcode, state.barcodes),
    decrementDailyLimit: (barcode: Barcode) => decrementDailyLimit(barcode, state.barcodes),
    toggleUnlimitedSwitch: (barcode: Barcode, event: Event) =>
      toggleUnlimitedSwitch(barcode, event, state.barcodes),
    applyLimitPreset: (barcode: Barcode, value: number) =>
      applyLimitPreset(barcode, value, state.barcodes),
  };

  function onFilterChange(value: string) {
    if (value) state.filterType.value = value;
  }

  function toggleOwned() {
    state.ownedOnly.value = !state.ownedOnly.value;
  }

  function goToAddTab() {
    state.activeTab.value = 'Add';
  }

  function setTab(tab: string) {
    state.activeTab.value = tab;
  }

  onMounted(() => {
    const initialTab = String(route.query.tab || 'Overview');
    const allowedTabs = ['Overview', 'Profile', 'Camera', 'Barcodes', 'Add', 'Devices', 'Passkeys'];
    if (allowedTabs.includes(initialTab)) state.activeTab.value = initialTab;
    settingsActions.loadDashboard();
  });

  watch(state.activeTab, (tab) => {
    router.replace({ query: { ...route.query, tab } }).catch(() => {});
  });

  return {
    ...state,
    ...computedState,
    ...barcodeActions,
    ...withBarcodes,
    updatingLimit,
    loadDashboard: settingsActions.loadDashboard,
    onSettingChange: settingsActions.onSettingChange,
    onFilterChange,
    toggleOwned,
    goToAddTab,
    setTab,
  };
}
