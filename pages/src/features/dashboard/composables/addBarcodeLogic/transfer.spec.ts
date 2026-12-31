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

  describe('transferDynamicBarcode', () => {
    it('requires HTML content without calling the API', async () => {
      const logic = useAddBarcodeLogic(emit);
      logic.transferHtml.value = '   ';

      await logic.transferDynamicBarcode();

      expect(logic.transferErrors.value.html).toBe('HTML content is required');
      expect(mockApiTransferDynamicBarcode).not.toHaveBeenCalled();
    });

    it('on success emits message + added and clears the HTML field', async () => {
      mockApiTransferDynamicBarcode.mockResolvedValue({
        status: 'success',
        message: 'Transferred!',
      });
      const logic = useAddBarcodeLogic(emit);
      logic.transferHtml.value = '<html>x</html>';

      await logic.transferDynamicBarcode();

      expect(mockApiTransferDynamicBarcode).toHaveBeenCalledWith('<html>x</html>');
      expect(logic.transferSuccess.value).toBe(true);
      expect(logic.transferSuccessMessage.value).toBe('Transferred!');
      expect(emit).toHaveBeenCalledWith('message', 'Transferred!', 'success');
      expect(emit).toHaveBeenCalledWith('added');
      expect(logic.transferHtml.value).toBe('');
      expect(logic.transferLoading.value).toBe(false);
    });

    it('maps 400 field errors into transferErrors and a joined transferError', async () => {
      mockApiTransferDynamicBarcode.mockRejectedValue(
        authError({
          status: 400,
          errors: {
            html: ['bad html'],
            barcode: 'bad barcode',
            name: ['bad name'],
            information_id: 'bad id',
          },
        })
      );
      const logic = useAddBarcodeLogic(emit);
      logic.transferHtml.value = '<html>x</html>';

      await logic.transferDynamicBarcode();

      expect(logic.transferErrors.value.html).toBe('bad html');
      expect(logic.transferErrors.value.barcode).toBe('bad barcode');
      expect(logic.transferErrors.value.name).toBe('bad name');
      expect(logic.transferErrors.value.information_id).toBe('bad id');
      expect(logic.transferError.value).toBe(
        'bad html; Barcode: bad barcode; Name: bad name; Student ID: bad id'
      );
      expect(logic.transferLoading.value).toBe(false);
    });

    it('reports a permission-denied message on 403', async () => {
      mockApiTransferDynamicBarcode.mockRejectedValue(authError({ status: 403 }));
      const logic = useAddBarcodeLogic(emit);
      logic.transferHtml.value = '<html>x</html>';

      await logic.transferDynamicBarcode();

      expect(logic.transferError.value).toBe('Permission denied. Please ensure you are logged in.');
    });
  });

  describe('clearTransferError', () => {
    it('resets all transfer error and success state', () => {
      const logic = useAddBarcodeLogic(emit);
      logic.transferErrors.value = { html: 'bad' };
      logic.transferError.value = 'something';
      logic.transferSuccess.value = true;
      logic.transferSuccessMessage.value = 'yay';

      logic.clearTransferError();

      expect(logic.transferErrors.value).toEqual({});
      expect(logic.transferError.value).toBe('');
      expect(logic.transferSuccess.value).toBe(false);
      expect(logic.transferSuccessMessage.value).toBe('');
    });
  });
});
