import type { Barcode, useBarcodeApi } from '@barcode';
import type { AuthenticatedRequestError } from '@auth';
import type { DashboardState } from './dashboardState';

type ActionApi = Pick<
  ReturnType<typeof useBarcodeApi>,
  'apiDeleteBarcode' | 'apiUpdateBarcodeShare'
>;

interface SettingsActions {
  autoSaveSettings: () => Promise<void>;
  loadDashboard: () => Promise<void>;
}

export function useDashboardBarcodeActions(
  state: DashboardState,
  api: ActionApi,
  settingsActions: SettingsActions
) {
  const { settings, pullSettings, barcodeToDelete, showConfirmDialog, barcodes } = state;
  const showMessage = state.showMessage;

  async function setActiveBarcode(barcode: Barcode) {
    if (!barcode) return;
    if (pullSettings.value.pull_setting === 'Enable') {
      showMessage(
        'Barcode selection is disabled when pull setting is enabled. Please disable pull setting first.',
        'danger'
      );
      return;
    }
    if (settings.value.barcode === barcode.barcode_uuid) return;
    settings.value.barcode = barcode.barcode_uuid;
    await settingsActions.autoSaveSettings();
  }

  async function deleteBarcode(barcode: Barcode) {
    if (!barcode?.is_owned_by_current_user) {
      showMessage('You can only delete your own barcode', 'danger');
      return;
    }
    barcodeToDelete.value = barcode.barcode_uuid;
    showConfirmDialog.value = true;
  }

  async function confirmDelete() {
    if (!barcodeToDelete.value) return;
    try {
      const response = await api.apiDeleteBarcode(barcodeToDelete.value);
      if (response.status === 'success') {
        showMessage(response.message, 'success');
        await settingsActions.loadDashboard();
      }
    } catch (error) {
      showMessage(`Failed to delete barcode: ${(error as Error).message}`, 'danger');
    } finally {
      showConfirmDialog.value = false;
      barcodeToDelete.value = null;
    }
  }

  async function toggleShare(barcode: Barcode) {
    if (!barcode?.is_owned_by_current_user) return;
    try {
      const next = !barcode.share_with_others;
      const response = await api.apiUpdateBarcodeShare(barcode.barcode_uuid, next);
      if (response?.status === 'success' && response.barcode) {
        const index = barcodes.value.findIndex(
          (item) => item.barcode_uuid === barcode.barcode_uuid
        );
        if (index !== -1) {
          barcodes.value[index].share_with_others = response.barcode.share_with_others;
        }
        showMessage(next ? 'Sharing enabled' : 'Sharing disabled', 'success');
      }
    } catch (error) {
      const e = error as AuthenticatedRequestError;
      showMessage(`Failed to update sharing: ${e?.message || 'Unknown error'}`, 'danger');
    }
  }

  return { setActiveBarcode, deleteBarcode, confirmDelete, toggleShare };
}
