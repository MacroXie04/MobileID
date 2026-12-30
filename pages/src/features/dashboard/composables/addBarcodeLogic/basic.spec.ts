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

  describe('addBarcode', () => {
    it('sets a required error and skips the API call when newBarcode is empty', async () => {
      const logic = useAddBarcodeLogic(emit);
      logic.newBarcode.value = '   ';

      await logic.addBarcode();

      expect(logic.errors.value.newBarcode).toBe('Barcode is required');
      expect(mockApiCreateBarcode).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
    });

    it('on success emits message + added and clears newBarcode', async () => {
      mockApiCreateBarcode.mockResolvedValue({ status: 'success', message: 'Barcode added!' });
      const logic = useAddBarcodeLogic(emit);
      logic.newBarcode.value = '123';

      await logic.addBarcode();

      expect(mockApiCreateBarcode).toHaveBeenCalledWith('123');
      expect(emit).toHaveBeenCalledWith('message', 'Barcode added!', 'success');
      expect(logic.newBarcode.value).toBe('');
      expect(emit).toHaveBeenCalledWith('added');
    });

    it('maps a 400 with errors.barcode array to the field error', async () => {
      mockApiCreateBarcode.mockRejectedValue(
        authError({ status: 400, errors: { barcode: ['taken'] } })
      );
      const logic = useAddBarcodeLogic(emit);
      logic.newBarcode.value = '123';

      await logic.addBarcode();

      expect(logic.errors.value.newBarcode).toBe('taken');
      expect(emit).not.toHaveBeenCalled();
    });

    it('reports "Barcode already exists" for a 400 message without errors.barcode', async () => {
      mockApiCreateBarcode.mockRejectedValue(
        authError({
          status: 400,
          errors: { other: ['x'] },
          message: 'barcode with this barcode already exists in the system',
        })
      );
      const logic = useAddBarcodeLogic(emit);
      logic.newBarcode.value = '123';

      await logic.addBarcode();

      expect(logic.errors.value.newBarcode).toBe('Barcode already exists');
    });

    it('reports "Invalid barcode" for a 400 with errors but an empty barcode array', async () => {
      mockApiCreateBarcode.mockRejectedValue(authError({ status: 400, errors: { barcode: [] } }));
      const logic = useAddBarcodeLogic(emit);
      logic.newBarcode.value = '123';

      await logic.addBarcode();

      expect(logic.errors.value.newBarcode).toBe('Invalid barcode');
    });

    it('emits a danger message for non-400 failures', async () => {
      mockApiCreateBarcode.mockRejectedValue(authError({ status: 500, message: 'boom' }));
      const logic = useAddBarcodeLogic(emit);
      logic.newBarcode.value = '123';

      await logic.addBarcode();

      expect(emit).toHaveBeenCalledWith('message', 'Failed to add barcode', 'danger');
      expect(logic.errors.value.newBarcode).toBeUndefined();
    });
  });

  describe('clearError', () => {
    it('removes a single field from errors', () => {
      const logic = useAddBarcodeLogic(emit);
      logic.errors.value = { newBarcode: 'Barcode is required', other: 'x' };

      logic.clearError('newBarcode');

      expect(logic.errors.value.newBarcode).toBeUndefined();
      expect(logic.errors.value.other).toBe('x');
    });
  });
});
