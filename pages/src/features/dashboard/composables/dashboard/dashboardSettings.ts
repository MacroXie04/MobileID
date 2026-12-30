import { nextTick, onUnmounted } from 'vue';
import type { AuthenticatedRequestError } from '@auth';
import type { useBarcodeApi } from '@barcode';
import type { DashboardState } from './dashboardState';

type SettingsApi = Pick<
  ReturnType<typeof useBarcodeApi>,
  'apiGetBarcodeDashboard' | 'apiUpdateBarcodeSettings'
>;

export function useDashboardSettings(
  state: DashboardState,
  api: SettingsApi,
  showMessage: DashboardState['showMessage']
) {
  const { loading, settings, pullSettings, barcodes, barcodeChoices, isSaving, errors } = state;
  let saveTimeout: ReturnType<typeof setTimeout> | null = null;

  async function loadDashboard() {
    try {
      loading.value = true;
      const data = await api.apiGetBarcodeDashboard();
      barcodeChoices.value = data.settings.barcode_choices || [];
      await nextTick();
      settings.value = {
        associate_user_profile_with_barcode: Boolean(
          data.settings.associate_user_profile_with_barcode
        ),
        scanner_detection_enabled: Boolean(data.settings.scanner_detection_enabled),
        prefer_front_camera:
          data.settings.prefer_front_camera !== undefined
            ? Boolean(data.settings.prefer_front_camera)
            : true,
        barcode: data.settings.barcode || null,
      };
      pullSettings.value = {
        pull_setting: data.pull_settings?.pull_setting || 'Disable',
        gender_setting: data.pull_settings?.gender_setting || 'Unknow',
      };
      barcodes.value = data.barcodes || [];
    } catch (error) {
      showMessage(`Failed to load dashboard: ${(error as Error).message}`, 'danger');
    } finally {
      loading.value = false;
    }
  }

  function applyResponse(response: Awaited<ReturnType<SettingsApi['apiUpdateBarcodeSettings']>>) {
    if (response.status !== 'success') return;
    if (response.settings?.barcode_choices) {
      barcodeChoices.value = response.settings.barcode_choices;
    }
    if (response.settings?.barcode !== undefined) {
      settings.value.barcode = response.settings.barcode || null;
    }
    for (const field of [
      'associate_user_profile_with_barcode',
      'scanner_detection_enabled',
      'prefer_front_camera',
    ] as const) {
      if (response.settings?.[field] !== undefined) {
        settings.value[field] = Boolean(response.settings[field]);
      }
    }
    if (response.pull_settings) {
      pullSettings.value = {
        pull_setting: response.pull_settings.pull_setting || 'Disable',
        gender_setting: response.pull_settings.gender_setting || 'Unknow',
      };
    }
  }

  async function autoSaveSettings() {
    const startTime = Date.now();
    try {
      isSaving.value = true;
      errors.value = {};
      const response = await api.apiUpdateBarcodeSettings({
        ...settings.value,
        barcode: settings.value.barcode || null,
        pull_settings: pullSettings.value,
      });
      applyResponse(response);
    } catch (error) {
      const e = error as AuthenticatedRequestError;
      if (e.status === 400 && e.errors) {
        errors.value = e.errors as Record<string, string>;
      } else {
        showMessage(`Failed to save settings: ${e.message}`, 'danger');
      }
    } finally {
      const remaining = Math.max(0, 1000 - (Date.now() - startTime));
      if (remaining) await new Promise((resolve) => setTimeout(resolve, remaining));
      isSaving.value = false;
    }
  }

  function onSettingChange() {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => autoSaveSettings(), 800);
  }

  onUnmounted(() => {
    if (saveTimeout) clearTimeout(saveTimeout);
  });

  return { loadDashboard, autoSaveSettings, onSettingChange };
}
