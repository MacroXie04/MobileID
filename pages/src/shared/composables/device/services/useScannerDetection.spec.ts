import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { useScannerDetection } from './useScannerDetection';

const mocks = vi.hoisted(() => ({
  requestPermission: vi.fn(),
  ensurePermission: vi.fn(),
  setupCameras: vi.fn(),
  startCamera: vi.fn(),
  stopCamera: vi.fn(),
  loadModel: vi.fn(),
  createFrameDetector: vi.fn(),
  detectFrame: vi.fn(),
  resetTracking: vi.fn(),
  cancelAnimationFrame: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('@shared/composables/device/services/useCameraPermission', () => ({
  useCameraPermission: () => ({
    hasCameraPermission: { value: false },
    ensureCameraPermission: mocks.requestPermission,
  }),
}));
vi.mock('./scannerDetectionCamera', () => ({
  ensureScannerCameraPermission: mocks.ensurePermission,
  setupScannerCameras: mocks.setupCameras,
  startScannerCamera: mocks.startCamera,
  stopScannerCamera: mocks.stopCamera,
}));
vi.mock('./scannerDetectionModel', () => ({ loadScannerModel: mocks.loadModel }));
vi.mock('./scannerDetectionFrame', () => ({ createFrameDetector: mocks.createFrameDetector }));
vi.mock('@shared/utils/services/logger', () => ({ logger: { error: mocks.logError } }));

let wrapper;

function mountScanner(options = {}) {
  let detection;
  wrapper = mount(
    defineComponent({
      setup() {
        detection = useScannerDetection(options);
        return () => null;
      },
    })
  );
  return detection;
}

describe('useScannerDetection', () => {
  beforeEach(() => {
    wrapper = undefined;
    vi.clearAllMocks();
    vi.stubGlobal('cancelAnimationFrame', mocks.cancelAnimationFrame);
    mocks.ensurePermission.mockResolvedValue(true);
    mocks.setupCameras.mockResolvedValue(true);
    mocks.startCamera.mockResolvedValue(true);
    mocks.loadModel.mockImplementation(async (model) => {
      model.value = {};
    });
    mocks.createFrameDetector.mockImplementation((context) => ({
      detectFrame: () => {
        context.animationFrameId.value = 17;
        mocks.detectFrame();
      },
      resetTracking: mocks.resetTracking,
    }));
  });

  afterEach(() => {
    wrapper?.unmount();
    vi.unstubAllGlobals();
  });

  it('starts detection and delegates camera preferences', async () => {
    const videoRef = ref(null);
    const canvasRef = ref(null);
    const detection = mountScanner({ videoRef, canvasRef, preferFrontCamera: false });

    await expect(detection.startDetection()).resolves.toBe(true);

    expect(detection.videoRef).toBe(videoRef);
    expect(detection.canvasRef).toBe(canvasRef);
    expect(mocks.loadModel).toHaveBeenCalledOnce();
    expect(mocks.ensurePermission.mock.calls[0][1]).toBe(false);
    expect(mocks.setupCameras.mock.calls[0][2]).toBe(false);
    expect(mocks.startCamera.mock.calls[0][3]).toBe(false);
    expect(mocks.detectFrame).toHaveBeenCalledOnce();
    expect(detection.isDetectionActive.value).toBe(true);
    expect(detection.detectionStatus.value).toBe('Scanning for scanner...');
  });

  it('reports a model that fails to become available', async () => {
    mocks.loadModel.mockResolvedValue(undefined);
    const onError = vi.fn();
    const detection = mountScanner({ onError });

    await expect(detection.startDetection()).resolves.toBe(false);

    expect(detection.detectionStatus.value).toBe('Failed to load model');
    expect(mocks.ensurePermission).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('reports denied camera permission', async () => {
    mocks.ensurePermission.mockResolvedValue(false);
    const onError = vi.fn();
    const detection = mountScanner({ onError });

    await expect(detection.startDetection()).resolves.toBe(false);

    expect(onError).toHaveBeenCalledWith(new Error('Camera permission denied'));
    expect(mocks.setupCameras).not.toHaveBeenCalled();
    expect(detection.isDetectionActive.value).toBe(false);
  });

  it('reports a camera that fails to start', async () => {
    mocks.startCamera.mockResolvedValue(false);
    const onError = vi.fn();
    const detection = mountScanner({ onError });

    await expect(detection.startDetection()).resolves.toBe(false);

    expect(onError).toHaveBeenCalledWith(new Error('Failed to start camera'));
    expect(mocks.detectFrame).not.toHaveBeenCalled();
  });

  it('logs and reports startup exceptions', async () => {
    const error = new Error('enumeration failed');
    mocks.setupCameras.mockRejectedValue(error);
    const onError = vi.fn();
    const detection = mountScanner({ onError });

    await expect(detection.startDetection()).resolves.toBe(false);

    expect(mocks.logError).toHaveBeenCalledWith('Failed to start detection:', error);
    expect(detection.detectionStatus.value).toBe('Failed to start detection');
    expect(onError).toHaveBeenCalledWith(error);
  });

  it('toggles detection and reuses the loaded model', async () => {
    const detection = mountScanner();

    await detection.toggleDetection();
    await detection.toggleDetection();

    expect(mocks.cancelAnimationFrame).toHaveBeenCalledWith(17);
    expect(mocks.stopCamera).toHaveBeenCalledOnce();
    expect(mocks.resetTracking).toHaveBeenCalledOnce();
    expect(detection.detectionStatus.value).toBe('Detection stopped');

    await detection.toggleDetection();
    expect(mocks.loadModel).toHaveBeenCalledOnce();
    expect(detection.isDetectionActive.value).toBe(true);
  });

  it('switches cameras only for a different non-empty id', async () => {
    const detection = mountScanner();
    await detection.switchCamera('camera-1');
    expect(mocks.startCamera).not.toHaveBeenCalled();

    await detection.startDetection();
    await detection.switchCamera('camera-2');
    await nextTick();

    expect(detection.selectedCameraId.value).toBe('camera-2');
    expect(mocks.startCamera.mock.calls.length).toBeGreaterThan(1);
    await detection.switchCamera('');
    expect(detection.selectedCameraId.value).toBe('camera-2');
  });

  it('stops detection when the component unmounts', async () => {
    const detection = mountScanner();
    await detection.startDetection();

    wrapper.unmount();
    wrapper = undefined;

    expect(mocks.stopCamera).toHaveBeenCalledOnce();
    expect(mocks.resetTracking).toHaveBeenCalledOnce();
    expect(detection.isDetectionActive.value).toBe(false);
  });
});
