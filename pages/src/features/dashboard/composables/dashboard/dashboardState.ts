import { ref } from 'vue';
import type { Barcode, BarcodeChoice, PullSettings } from '@barcode';
import type { DashboardSettings } from '@dashboard/types/dashboard';

export function useDashboardState() {
  const loading = ref(true);
  const message = ref('');
  const messageType = ref<'success' | 'danger'>('success');
  const errors = ref<Record<string, string>>({});
  const isSaving = ref(false);
  const activeTab = ref('Overview');
  const settings = ref<DashboardSettings>({
    associate_user_profile_with_barcode: false,
    scanner_detection_enabled: false,
    prefer_front_camera: true,
    barcode: null,
  });
  const pullSettings = ref<Required<PullSettings>>({
    pull_setting: 'Disable',
    gender_setting: 'Unknow',
  });
  const barcodes = ref<Barcode[]>([]);
  const barcodeChoices = ref<BarcodeChoice[]>([]);
  const filterType = ref('All');
  const ownedOnly = ref(false);
  const showConfirmDialog = ref(false);
  const barcodeToDelete = ref<string | number | null>(null);

  function showMessage(text: string, type: 'success' | 'danger' = 'success') {
    message.value = text;
    messageType.value = type;
    setTimeout(() => {
      message.value = '';
    }, 5000);
  }

  return {
    loading,
    message,
    messageType,
    errors,
    isSaving,
    activeTab,
    settings,
    pullSettings,
    barcodes,
    barcodeChoices,
    filterType,
    ownedOnly,
    showConfirmDialog,
    barcodeToDelete,
    showMessage,
  };
}

export type DashboardState = ReturnType<typeof useDashboardState>;
