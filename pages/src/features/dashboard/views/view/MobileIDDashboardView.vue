<template src="../templates/MobileIDDashboardView.html"></template>

<script setup lang="ts">
import {
  SettingsCard,
  CameraSettingsCard,
  BarcodesListCard,
  AddBarcodeCard,
  DevicesCard,
  ProfileTabCard,
  tabs,
  useBarcodeDashboardViewSetup,
} from './MobileIDDashboardView.setup';

const {
  router,
  formatDate,
  formatRelativeTime,
  message,
  messageType,
  errors,
  isSaving,
  activeTab,
  settings,
  pullSettings,
  barcodeChoices,
  filterType,
  ownedOnly,
  showConfirmDialog,
  isDynamicSelected,
  currentBarcodeHasProfile,
  selectedBarcode,
  filteredBarcodes,
  hasActiveFilters,
  currentBarcodeInfo,
  updatingLimit,
  loadDashboard,
  onSettingChange,
  setActiveBarcode,
  deleteBarcode,
  confirmDelete,
  toggleShare,
  onFilterChange,
  toggleOwned,
  setTab,
  showMessage,
  updateDailyLimit,
  incrementDailyLimit,
  decrementDailyLimit,
  toggleUnlimitedSwitch,
  applyLimitPreset,
} = useBarcodeDashboardViewSetup();
</script>

<style src="../styles/MobileIDDashboardView.css"></style>
