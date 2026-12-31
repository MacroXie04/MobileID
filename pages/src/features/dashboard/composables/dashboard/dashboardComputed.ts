import { computed } from 'vue';
import type { DashboardState } from './dashboardState';

export function useDashboardComputed(state: DashboardState) {
  const { settings, barcodeChoices, barcodes, ownedOnly, filterType } = state;
  const currentChoice = computed(() => {
    if (!settings.value.barcode) return null;
    return barcodeChoices.value.find((choice) => choice.id === settings.value.barcode) || null;
  });
  const isDynamicSelected = computed(() => currentChoice.value?.barcode_type === 'DynamicBarcode');
  const currentBarcodeHasProfile = computed(() => currentChoice.value?.has_profile_addon || false);
  const selectedBarcode = computed(() => {
    if (!settings.value.barcode) return null;
    return barcodes.value.find((item) => item.barcode_uuid === settings.value.barcode) || null;
  });
  const filteredBarcodes = computed(() => {
    let result = [...barcodes.value];
    if (ownedOnly.value) result = result.filter((item) => item.is_owned_by_current_user);
    if (filterType.value === 'Dynamic') {
      result = result.filter((item) => item.barcode_type === 'DynamicBarcode');
    } else if (filterType.value === 'Static') {
      result = result.filter((item) => item.barcode_type === 'Others');
    }
    return result;
  });
  const hasActiveFilters = computed(() => filterType.value !== 'All' || ownedOnly.value);
  const currentBarcodeInfo = computed(() => {
    const current = currentChoice.value;
    return current ? `${current.barcode_type} ending with ...${current.barcode.slice(-4)}` : null;
  });

  return {
    isDynamicSelected,
    currentBarcodeHasProfile,
    selectedBarcode,
    filteredBarcodes,
    hasActiveFilters,
    currentBarcodeInfo,
  };
}
