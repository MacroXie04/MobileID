import { computed, ref, watch, onUnmounted } from 'vue';
import { useScannerDetection } from '@shared/composables/device/services/useScannerDetection';
import { logger } from '@shared/utils/services/logger';

// CSS - use shared dashboard styles
import '@dashboard/styles/BarcodeDashboard.css';

export interface CameraSettingsCardProps {
  scannerDetectionEnabled?: boolean;
  preferFrontCamera?: boolean;
}

export interface CameraSettingsCardSetupArgs {
  props?: CameraSettingsCardProps;
}

export const propsDefinition = {
  scannerDetectionEnabled: {
    type: Boolean,
    default: false,
  },
  preferFrontCamera: {
    type: Boolean,
    default: true,
  },
};

export const emitsDefinition = ['update-scanner-detection', 'update-prefer-front-camera'];

export function useCameraSettingsCardSetup(args: CameraSettingsCardSetupArgs = {}) {
  const { props } = args;
  const componentProps = props ?? {
    scannerDetectionEnabled: false,
    preferFrontCamera: true,
  };

  // Template refs
  const videoElement = ref(null);
  const detectionCanvas = ref(null);

  // Permission state
  const isRequestingPermission = ref(false);
  const permissionDenied = ref(false);

  // Scanner detection composable
  const {
    isDetectionActive,
    isModelLoading,
    detectionStatus,
    cameras,
    selectedCameraId,
    detectedObjects,
    hasCameraPermission,
    stopDetection,
    toggleDetection: toggleDetectionBase,
    switchCamera,
    ensureCameraPermission,
  } = useScannerDetection({
    preferFrontCamera: componentProps.preferFrontCamera,
    onDetected: (objects) => {
      logger.debug('CameraSettings: Scanner detected:', objects);
    },
    onError: (error) => {
      logger.error('CameraSettings: Detection error:', error);
    },
    videoRef: videoElement,
    canvasRef: detectionCanvas,
  });

  // Computed
  const statusClass = computed(() => {
    if (isModelLoading.value) return 'loading';
    if (isDetectionActive.value) return 'active';
    return 'inactive';
  });

  const statusIcon = computed(() => {
    if (isModelLoading.value) return 'hourglass_empty';
    if (isDetectionActive.value) return 'videocam';
    return 'videocam_off';
  });

  // Methods
  async function requestCameraPermission() {
    isRequestingPermission.value = true;
    permissionDenied.value = false;

    try {
      const granted = await ensureCameraPermission();
      if (!granted) {
        permissionDenied.value = true;
      }
    } catch (error) {
      logger.error('Permission request error:', error);
      permissionDenied.value = true;
    } finally {
      isRequestingPermission.value = false;
    }
  }

  async function toggleDetection() {
    await toggleDetectionBase();
  }

  // Camera selection from the settings list child (emits the deviceId directly).
  function handleCameraChangeId(cameraId: string) {
    switchCamera(cameraId);
  }

  // Stop detection when disabled
  watch(
    () => componentProps.scannerDetectionEnabled,
    (enabled) => {
      if (!enabled && isDetectionActive.value) {
        stopDetection();
      }
    }
  );

  // Cleanup
  onUnmounted(() => {
    stopDetection();
  });

  return {
    videoElement,
    detectionCanvas,
    isRequestingPermission,
    permissionDenied,
    isDetectionActive,
    isModelLoading,
    detectionStatus,
    cameras,
    selectedCameraId,
    detectedObjects,
    hasCameraPermission,
    requestCameraPermission,
    toggleDetection,
    handleCameraChangeId,
    statusClass,
    statusIcon,
  };
}
