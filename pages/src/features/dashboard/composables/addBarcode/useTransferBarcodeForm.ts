import { ref } from 'vue';
import type { TransferDynamicBarcodeResponse } from '@barcode';
import type { AuthenticatedRequestError } from '@auth';
import type { AddBarcodeEmit } from '@dashboard/types/dashboard';

type Transfer = (html: string) => Promise<TransferDynamicBarcodeResponse>;
type FieldErrors = Record<string, string | string[]>;

export function useTransferBarcodeForm(apiTransfer: Transfer, emit: AddBarcodeEmit) {
  const transferHtml = ref('');
  const transferLoading = ref(false);
  const transferSuccess = ref(false);
  const transferSuccessMessage = ref('');
  const transferError = ref('');
  const transferErrors = ref<Record<string, string>>({});

  function clearTransferError() {
    transferErrors.value = {};
    transferError.value = '';
    transferSuccess.value = false;
    transferSuccessMessage.value = '';
  }

  function handleError(error: unknown) {
    const e = error as AuthenticatedRequestError;
    const errors = e.errors as FieldErrors | undefined;
    if (e.status === 400 && errors) {
      const messages: string[] = [];
      const fields = {
        html: '',
        barcode: 'Barcode',
        name: 'Name',
        information_id: 'Student ID',
      } as const;
      for (const [field, label] of Object.entries(fields)) {
        const value = errors[field];
        if (value) {
          const message = Array.isArray(value) ? value[0] : value;
          transferErrors.value[field] = message;
          messages.push(label ? `${label}: ${message}` : message);
        }
      }
      transferError.value = messages.length ? messages.join('; ') : 'Could not parse HTML content';
    } else if (e.status === 403) {
      transferError.value = 'Permission denied. Please ensure you are logged in.';
    } else {
      transferError.value = e.message || 'Network error occurred';
    }
  }

  async function transferDynamicBarcode() {
    try {
      clearTransferError();
      if (!transferHtml.value.trim()) {
        transferErrors.value.html = 'HTML content is required';
        return;
      }
      transferLoading.value = true;
      const data = await apiTransfer(transferHtml.value);
      if (data?.status === 'success') {
        transferSuccess.value = true;
        transferSuccessMessage.value = data.message || 'Dynamic barcode transferred successfully!';
        transferHtml.value = '';
        emit('message', transferSuccessMessage.value, 'success');
        emit('added');
      } else {
        transferError.value = data?.message || 'Failed to transfer dynamic barcode';
      }
    } catch (error) {
      handleError(error);
    } finally {
      transferLoading.value = false;
    }
  }

  return {
    transferHtml,
    transferLoading,
    transferSuccess,
    transferSuccessMessage,
    transferError,
    transferErrors,
    clearTransferError,
    transferDynamicBarcode,
  };
}
