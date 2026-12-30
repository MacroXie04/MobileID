import { nextTick, onUnmounted, ref, shallowRef, watch } from 'vue';
import type { Ref } from 'vue';
import type { DetectedObject, ObjectDetection } from '@tensorflow-models/coco-ssd';
import { useCameraPermission } from '@shared/composables/device/services/useCameraPermission';
import { logger } from '@shared/utils/services/logger';
import {
  ensureScannerCameraPermission,
  setupScannerCameras,
  startScannerCamera,
  stopScannerCamera,
} from './scannerDetectionCamera';
import { createFrameDetector } from './scannerDetectionFrame';
import { loadScannerModel } from './scannerDetectionModel';

export interface ScannerDetectionOptions {
  onDetected?: (objects: DetectedObject[]) => void;
  onError?: (error: unknown) => void;
  preferFrontCamera?: boolean;
  videoRef?: Ref<HTMLVideoElement | null>;
  canvasRef?: Ref<HTMLCanvasElement | null>;
}

export function useScannerDetection(options: ScannerDetectionOptions = {}) {
  const {
    onDetected,
    onError,
    preferFrontCamera = true,
    videoRef: externalVideoRef,
    canvasRef: externalCanvasRef,
  } = options;
  const { hasCameraPermission, ensureCameraPermission: requestPermission } = useCameraPermission();
  const isDetectionActive = ref(false);
  const isModelLoading = ref(false);
  const isModelLoaded = ref(false);
  const detectionStatus = ref('Ready to start detection');
  const videoRef = externalVideoRef || ref<HTMLVideoElement | null>(null);
  const canvasRef = externalCanvasRef || ref<HTMLCanvasElement | null>(null);
  const cameras = ref<MediaDeviceInfo[]>([]);
  const selectedCameraId = ref<string | null>(null);
  const detectedObjects = ref<DetectedObject[]>([]);
  const lastDetectionTime = ref<number | null>(null);
  const model = shallowRef<ObjectDetection | null>(null);
  const stream = ref<MediaStream | null>(null);
  const animationFrameId = ref<number | null>(null);

  function loadModel() {
    return loadScannerModel(model, isModelLoading, isModelLoaded, detectionStatus, onError);
  }

  function ensureCameraPermission() {
    return ensureScannerCameraPermission(
      requestPermission,
      preferFrontCamera,
      stream,
      detectionStatus
    );
  }

  function setupCameras() {
    return setupScannerCameras(cameras, selectedCameraId, preferFrontCamera, detectionStatus);
  }

  function startCamera() {
    return startScannerCamera(
      stream,
      videoRef,
      selectedCameraId,
      preferFrontCamera,
      detectionStatus
    );
  }

  const detector = createFrameDetector({
    model,
    videoRef,
    canvasRef,
    isDetectionActive,
    detectedObjects,
    lastDetectionTime,
    detectionStatus,
    animationFrameId,
    onDetected,
  });

  async function startDetection() {
    try {
      detectionStatus.value = 'Starting detection...';
      if (!model.value) await loadModel();
      if (!model.value) {
        detectionStatus.value = 'Failed to load model';
        return false;
      }
      if (!(await ensureCameraPermission())) {
        onError?.(new Error('Camera permission denied'));
        return false;
      }
      await setupCameras();
      if (!(await startCamera())) {
        onError?.(new Error('Failed to start camera'));
        return false;
      }
      await nextTick();
      isDetectionActive.value = true;
      detectionStatus.value = 'Scanning for scanner...';
      detector.detectFrame();
      return true;
    } catch (error) {
      logger.error('Failed to start detection:', error);
      detectionStatus.value = 'Failed to start detection';
      onError?.(error);
      return false;
    }
  }

  function stopDetection() {
    isDetectionActive.value = false;
    if (animationFrameId.value !== null) {
      cancelAnimationFrame(animationFrameId.value);
      animationFrameId.value = null;
    }
    stopScannerCamera(stream, videoRef);
    detector.resetTracking();
    detectionStatus.value = 'Detection stopped';
  }

  async function toggleDetection() {
    if (isDetectionActive.value) stopDetection();
    else await startDetection();
  }

  async function switchCamera(cameraId: string) {
    if (cameraId && cameraId !== selectedCameraId.value) {
      selectedCameraId.value = cameraId;
      if (isDetectionActive.value) await startCamera();
    }
  }

  watch(selectedCameraId, async (newId, oldId) => {
    if (isDetectionActive.value && newId && oldId && newId !== oldId) await startCamera();
  });

  onUnmounted(() => {
    stopDetection();
    model.value = null;
  });

  return {
    isDetectionActive,
    isModelLoading,
    isModelLoaded,
    detectionStatus,
    videoRef,
    canvasRef,
    cameras,
    selectedCameraId,
    hasCameraPermission,
    detectedObjects,
    lastDetectionTime,
    loadModel,
    startDetection,
    stopDetection,
    toggleDetection,
    switchCamera,
    ensureCameraPermission,
  };
}
