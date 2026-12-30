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

  describe('createDynamicBarcode validation', () => {
    it('rejects a non-numeric barcode without calling the API', async () => {
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = 'abcd';
      logic.dynamicName.value = 'Jane';
      logic.dynamicInformationId.value = '999';

      await logic.createDynamicBarcode();

      expect(logic.dynamicErrors.value.barcode).toBe('Barcode must contain only digits');
      expect(mockApiCreateDynamicBarcodeWithProfile).not.toHaveBeenCalled();
    });

    it('rejects a barcode that is not exactly 14 digits', async () => {
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = '12345';
      logic.dynamicName.value = 'Jane';
      logic.dynamicInformationId.value = '999';

      await logic.createDynamicBarcode();

      expect(logic.dynamicErrors.value.barcode).toBe('Barcode must be exactly 14 digits');
      expect(mockApiCreateDynamicBarcodeWithProfile).not.toHaveBeenCalled();
    });

    it('requires a name', async () => {
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = '12345678901234';
      logic.dynamicName.value = '';
      logic.dynamicInformationId.value = '999';

      await logic.createDynamicBarcode();

      expect(logic.dynamicErrors.value.name).toBe('Name is required');
      expect(mockApiCreateDynamicBarcodeWithProfile).not.toHaveBeenCalled();
    });

    it('requires an information_id (Student ID)', async () => {
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = '12345678901234';
      logic.dynamicName.value = 'Jane';
      logic.dynamicInformationId.value = '';

      await logic.createDynamicBarcode();

      expect(logic.dynamicErrors.value.information_id).toBe('Student ID is required');
      expect(mockApiCreateDynamicBarcodeWithProfile).not.toHaveBeenCalled();
    });
  });

  describe('createDynamicBarcode success', () => {
    it('calls the API with trimmed payload, emits message + added, and clears fields', async () => {
      mockApiCreateDynamicBarcodeWithProfile.mockResolvedValue({
        status: 'success',
        message: 'Profile created!',
      });
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = ' 12345678901234 ';
      logic.dynamicName.value = ' Jane ';
      logic.dynamicInformationId.value = ' 999 ';
      logic.dynamicGender.value = 'Female';
      logic.dynamicAvatar.value = ' data:image ';

      await logic.createDynamicBarcode();

      expect(mockApiCreateDynamicBarcodeWithProfile).toHaveBeenCalledWith({
        barcode: '12345678901234',
        name: 'Jane',
        information_id: '999',
        gender: 'Female',
        avatar: 'data:image',
      });
      expect(logic.dynamicSuccess.value).toBe(true);
      expect(logic.dynamicSuccessMessage.value).toBe('Profile created!');
      expect(emit).toHaveBeenCalledWith('message', 'Profile created!', 'success');
      expect(emit).toHaveBeenCalledWith('added');
      expect(logic.dynamicBarcode.value).toBe('');
      expect(logic.dynamicName.value).toBe('');
      expect(logic.dynamicInformationId.value).toBe('');
      expect(logic.dynamicGender.value).toBe('Unknow');
      expect(logic.dynamicAvatar.value).toBe('');
      expect(logic.dynamicLoading.value).toBe(false);
    });

    it('omits avatar from the payload when it is blank', async () => {
      mockApiCreateDynamicBarcodeWithProfile.mockResolvedValue({ status: 'success' });
      const logic = useAddBarcodeLogic(emit);
      logic.dynamicBarcode.value = '12345678901234';
      logic.dynamicName.value = 'Jane';
      logic.dynamicInformationId.value = '999';
      logic.dynamicAvatar.value = '   ';

      await logic.createDynamicBarcode();

      expect(mockApiCreateDynamicBarcodeWithProfile).toHaveBeenCalledWith({
        barcode: '12345678901234',
        name: 'Jane',
        information_id: '999',
        gender: 'Unknow',
      });
    });
  });
});
