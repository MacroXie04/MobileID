import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useAddBarcodeLogic } from '@dashboard/composables/facades/useAddBarcodeLogic';

const {
  mockApiCreateBarcode,
  mockApiCreateDynamicBarcodeWithProfile,
  mockApiTransferDynamicBarcode,
} = vi.hoisted(() => ({
  mockApiCreateBarcode: vi.fn(),
  mockApiCreateDynamicBarcodeWithProfile: vi.fn(),
  mockApiTransferDynamicBarcode: vi.fn(),
}));

vi.mock('@barcode', () => ({
  useBarcodeApi: () => ({
    apiCreateBarcode: (...args: unknown[]) => mockApiCreateBarcode(...args),
    apiCreateDynamicBarcodeWithProfile: (...args: unknown[]) =>
      mockApiCreateDynamicBarcodeWithProfile(...args),
    apiTransferDynamicBarcode: (...args: unknown[]) => mockApiTransferDynamicBarcode(...args),
  }),
  useBarcodeScanner: () => ({
    showScanner: ref(false),
    scanning: ref(false),
    scannerStatus: ref(''),
    videoRef: ref(null),
    cameras: ref([]),
    selectedCameraId: ref(null),
    toggleScanner: vi.fn(),
    hasCameraPermission: ref(false),
    ensureCameraPermission: vi.fn(),
  }),
}));

function authError({
  status,
  errors,
  message,
}: {
  status?: number;
  errors?: Record<string, string | string[]>;
  message?: string;
}) {
  return { status, errors, message };
}

describe('useAddBarcodeLogic', () => {
  let emit;

  beforeEach(() => {
    vi.clearAllMocks();
    emit = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('createDynamicBarcode error handling', () => {
    it('maps 400 field errors into dynamicErrors and a joined dynamicError', async () => {
      mockApiCreateDynamicBarcodeWithProfile.mockRejectedValue(
        authError({
          status: 400,
          errors: {
            barcode: ['bad barcode'],
            name: 'bad name',
            information_id: ['bad id'],
            avatar: ['bad avatar'],
          },
        })
      );
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = '12345678901234';
      logic.dynamicName.value = 'Jane';
      logic.dynamicInformationId.value = '999';

      await logic.createDynamicBarcode();

      expect(logic.dynamicErrors.value.barcode).toBe('bad barcode');
      expect(logic.dynamicErrors.value.name).toBe('bad name');
      expect(logic.dynamicErrors.value.information_id).toBe('bad id');
      expect(logic.dynamicErrors.value.avatar).toBe('bad avatar');
      expect(logic.dynamicError.value).toBe(
        'Barcode: bad barcode; Name: bad name; Student ID: bad id; Avatar: bad avatar'
      );
      expect(logic.dynamicLoading.value).toBe(false);
    });

    it('reports a permission-denied message on 403', async () => {
      mockApiCreateDynamicBarcodeWithProfile.mockRejectedValue(authError({ status: 403 }));
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = '12345678901234';
      logic.dynamicName.value = 'Jane';
      logic.dynamicInformationId.value = '999';

      await logic.createDynamicBarcode();

      expect(logic.dynamicError.value).toBe('Permission denied. Please ensure you are logged in.');
    });
  });

  describe('clearDynamicError', () => {
    it('removes a single field and resets dynamic success/error state', () => {
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicErrors.value = { barcode: 'bad', name: 'keep' };
      logic.dynamicError.value = 'something';
      logic.dynamicSuccess.value = true;
      logic.dynamicSuccessMessage.value = 'yay';

      logic.clearDynamicError('barcode');

      expect(logic.dynamicErrors.value.barcode).toBeUndefined();
      expect(logic.dynamicErrors.value.name).toBe('keep');
      expect(logic.dynamicError.value).toBe('');
      expect(logic.dynamicSuccess.value).toBe(false);
      expect(logic.dynamicSuccessMessage.value).toBe('');
    });
  });
});
