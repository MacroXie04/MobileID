import { ref } from 'vue';
import type { CreateDynamicBarcodePayload, GenerateBarcodeResponse } from '@barcode';
import type { AuthenticatedRequestError } from '@auth';
import type { AddBarcodeEmit } from '@dashboard/types/dashboard';

type CreateDynamic = (data: CreateDynamicBarcodePayload) => Promise<GenerateBarcodeResponse>;
type FieldErrors = Record<string, string | string[]>;

function firstError(value: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export function useDynamicBarcodeForm(apiCreate: CreateDynamic, emit: AddBarcodeEmit) {
  const dynamicBarcode = ref('');
  const dynamicName = ref('');
  const dynamicInformationId = ref('');
  const dynamicGender = ref('Unknow');
  const dynamicAvatar = ref('');
  const dynamicLoading = ref(false);
  const dynamicSuccess = ref(false);
  const dynamicSuccessMessage = ref('');
  const dynamicError = ref('');
  const dynamicErrors = ref<Record<string, string>>({});

  function clearDynamicError(field: string) {
    delete dynamicErrors.value[field];
    dynamicError.value = '';
    dynamicSuccess.value = false;
    dynamicSuccessMessage.value = '';
  }

  function validate() {
    const barcode = dynamicBarcode.value.trim();
    if (!barcode) dynamicErrors.value.barcode = 'Barcode is required';
    else if (!/^\d+$/.test(barcode)) {
      dynamicErrors.value.barcode = 'Barcode must contain only digits';
    } else if (barcode.length !== 14) {
      dynamicErrors.value.barcode = 'Barcode must be exactly 14 digits';
    }
    if (!dynamicName.value.trim()) dynamicErrors.value.name = 'Name is required';
    if (!dynamicInformationId.value.trim()) {
      dynamicErrors.value.information_id = 'Student ID is required';
    }
    return Object.keys(dynamicErrors.value).length === 0;
  }

  function handleError(error: unknown) {
    const e = error as AuthenticatedRequestError;
    const errors = e.errors as FieldErrors | undefined;
    if (e.status === 400 && errors) {
      const messages: string[] = [];
      const fields = {
        barcode: 'Barcode',
        name: 'Name',
        information_id: 'Student ID',
        avatar: 'Avatar',
      } as const;
      for (const [field, label] of Object.entries(fields)) {
        const value = errors[field];
        if (value) {
          const message = firstError(value);
          dynamicErrors.value[field] = message;
          messages.push(`${label}: ${message}`);
        }
      }
      dynamicError.value = messages.length ? messages.join('; ') : e.message || 'Invalid request';
    } else if (e.status === 403) {
      dynamicError.value = 'Permission denied. Please ensure you are logged in.';
    } else {
      dynamicError.value = e.message || 'Network error occurred';
    }
  }

  function resetForm() {
    dynamicBarcode.value = '';
    dynamicName.value = '';
    dynamicInformationId.value = '';
    dynamicGender.value = 'Unknow';
    dynamicAvatar.value = '';
  }

  async function createDynamicBarcode() {
    try {
      dynamicError.value = '';
      dynamicSuccess.value = false;
      dynamicSuccessMessage.value = '';
      dynamicErrors.value = {};
      if (!validate()) return;
      dynamicLoading.value = true;
      const payload: CreateDynamicBarcodePayload = {
        barcode: dynamicBarcode.value.trim(),
        name: dynamicName.value.trim(),
        information_id: dynamicInformationId.value.trim(),
        gender: dynamicGender.value,
      };
      if (dynamicAvatar.value.trim()) payload.avatar = dynamicAvatar.value.trim();
      const data = await apiCreate(payload);
      if (data?.status === 'success') {
        dynamicSuccess.value = true;
        dynamicSuccessMessage.value =
          data.message || 'Dynamic barcode with profile created successfully!';
        resetForm();
        emit('message', dynamicSuccessMessage.value, 'success');
        emit('added');
      } else {
        dynamicError.value = data?.message || 'Failed to create dynamic barcode';
      }
    } catch (error) {
      handleError(error);
    } finally {
      dynamicLoading.value = false;
    }
  }

  return {
    dynamicBarcode,
    dynamicName,
    dynamicInformationId,
    dynamicGender,
    dynamicAvatar,
    dynamicLoading,
    dynamicSuccess,
    dynamicSuccessMessage,
    dynamicError,
    dynamicErrors,
    clearDynamicError,
    createDynamicBarcode,
  };
}
