import { ref } from 'vue';
import { useBarcodeApi, useBarcodeScanner } from '@barcode';
import type { AuthenticatedRequestError } from '@auth';
import { logger } from '@shared/utils/services/logger';
import type { AddBarcodeEmit } from '@dashboard/types/dashboard';
import { useDynamicBarcodeForm } from '../addBarcode/useDynamicBarcodeForm';
import { useTransferBarcodeForm } from '../addBarcode/useTransferBarcodeForm';

export function useAddBarcodeLogic(emit: AddBarcodeEmit = () => {}) {
  const { apiCreateBarcode, apiCreateDynamicBarcodeWithProfile, apiTransferDynamicBarcode } =
    useBarcodeApi();
  const addSectionLocal = ref(null);
  const newBarcode = ref('');
  const errors = ref<Record<string, string>>({});
  const isRequestingPermission = ref(false);
  const permissionDenied = ref(false);

  const {
    showScanner,
    scanning,
    scannerStatus,
    videoRef,
    cameras,
    selectedCameraId,
    toggleScanner,
    hasCameraPermission,
    ensureCameraPermission,
  } = useBarcodeScanner({
    onScan: (code) => {
      newBarcode.value = code;
      emit('message', 'Barcode scanned successfully!', 'success');
    },
    onError: (error) => emit('message', error.message || 'Scanner error occurred', 'danger'),
  });

  async function requestCameraPermission() {
    isRequestingPermission.value = true;
    permissionDenied.value = false;
    try {
      const { granted } = await ensureCameraPermission({
        facingMode: 'environment',
        stopStream: true,
      });
      if (!granted) permissionDenied.value = true;
    } catch (error) {
      logger.error('Permission request error:', error);
      permissionDenied.value = true;
    } finally {
      isRequestingPermission.value = false;
    }
  }

  function clearError(field: string) {
    delete errors.value[field];
  }

  async function addBarcode() {
    try {
      errors.value = {};
      if (!newBarcode.value.trim()) {
        errors.value.newBarcode = 'Barcode is required';
        return;
      }
      const response = await apiCreateBarcode(newBarcode.value);
      if (response.status === 'success') {
        emit('message', response.message, 'success');
        newBarcode.value = '';
        emit('added');
      }
    } catch (error) {
      const e = error as AuthenticatedRequestError;
      const fieldErrors = e.errors as Record<string, string | string[]> | undefined;
      if (e.status === 400 && fieldErrors) {
        if (fieldErrors.barcode?.length) {
          errors.value.newBarcode = fieldErrors.barcode[0];
        } else if (e.message?.includes('barcode with this barcode already exists')) {
          errors.value.newBarcode = 'Barcode already exists';
        } else {
          errors.value.newBarcode = 'Invalid barcode';
        }
      } else {
        emit('message', 'Failed to add barcode', 'danger');
      }
    }
  }

  const dynamicForm = useDynamicBarcodeForm(apiCreateDynamicBarcodeWithProfile, emit);
  const transferForm = useTransferBarcodeForm(apiTransferDynamicBarcode, emit);

  return {
    addSectionLocal,
    newBarcode,
    errors,
    ...dynamicForm,
    ...transferForm,
    showScanner,
    scanning,
    scannerStatus,
    videoRef,
    cameras,
    selectedCameraId,
    toggleScanner,
    hasCameraPermission,
    isRequestingPermission,
    permissionDenied,
    requestCameraPermission,
    clearError,
    addBarcode,
  };
}
