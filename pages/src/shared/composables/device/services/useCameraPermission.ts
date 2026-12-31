import { ref } from 'vue';
import { logger } from '@shared/utils/services/logger';

export interface CameraPermissionOptions {
  /** 'user' for front camera, 'environment' for back camera. Default 'environment'. */
  facingMode?: 'user' | 'environment';
  /** When true, the MediaStream is stopped immediately after permission is granted. Default false. */
  stopStream?: boolean;
}

/**
 * Shared camera permission state - singleton pattern
 * This ensures camera permission state is synchronized across all components
 */
const hasCameraPermission = ref(false);
const isCheckingPermission = ref(false);
const permissionDenied = ref(false);

// Track listener for cleanup
let permissionChangeHandler: (() => void) | null = null;
let permissionStatusRef: PermissionStatus | null = null;

// Check existing permission on module load
checkExistingPermission();

/**
 * Check if camera permission was already granted using Permissions API
 * @returns {Promise<boolean>} True if permission is granted
 */
async function checkExistingPermission() {
  if (isCheckingPermission.value) return hasCameraPermission.value;

  isCheckingPermission.value = true;
  try {
    // Use Permissions API to check camera status
    if (navigator.permissions && navigator.permissions.query) {
      const result = await navigator.permissions.query({ name: 'camera' as PermissionName });
      if (result.state === 'granted') {
        hasCameraPermission.value = true;
        permissionDenied.value = false;
      } else if (result.state === 'denied') {
        hasCameraPermission.value = false;
        permissionDenied.value = true;
      }

      // Clean up previous listener if any
      if (permissionStatusRef && permissionChangeHandler) {
        permissionStatusRef.removeEventListener('change', permissionChangeHandler);
      }

      // Listen for permission changes
      permissionChangeHandler = () => {
        if (result.state === 'granted') {
          hasCameraPermission.value = true;
          permissionDenied.value = false;
        } else if (result.state === 'denied') {
          hasCameraPermission.value = false;
          permissionDenied.value = true;
        } else {
          hasCameraPermission.value = false;
          permissionDenied.value = false;
        }
      };
      permissionStatusRef = result;
      result.addEventListener('change', permissionChangeHandler);
    }
  } catch (_err) {
    // Permissions API may not be supported, that's ok
    logger.debug('Permissions API not supported, will check on request');
  } finally {
    isCheckingPermission.value = false;
  }
  return hasCameraPermission.value;
}

/**
 * Request and ensure camera permission
 * @param {Object} options - Options for camera request
 * @param {string} options.facingMode - 'user' for front camera, 'environment' for back camera
 * @param {boolean} options.stopStream - Whether to stop stream after permission granted (default: true)
 * @returns {Promise<{granted: boolean, stream: MediaStream|null, error: string|null}>} Permission result
 */
async function ensureCameraPermission(options: CameraPermissionOptions = {}) {
  const { facingMode = 'environment', stopStream = false } = options;

  try {
    if (!navigator?.mediaDevices?.getUserMedia) {
      return { granted: false, stream: null, error: 'Camera not supported' };
    }

    const constraints = {
      video: {
        facingMode,
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    hasCameraPermission.value = true;
    permissionDenied.value = false;

    // Optionally stop stream immediately after getting permission
    if (stopStream) {
      stream.getTracks().forEach((t) => t.stop());
      return { granted: true, stream: null, error: null };
    }

    return { granted: true, stream, error: null };
  } catch (err) {
    logger.error('Camera permission error:', err);
    hasCameraPermission.value = false;
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      permissionDenied.value = true;
    }
    return { granted: false, stream: null, error: err.message };
  }
}

/**
 * Composable for shared camera permission state
 * @returns {Object} Camera permission state and methods
 */
export function useCameraPermission() {
  return {
    hasCameraPermission,
    isCheckingPermission,
    permissionDenied,
    checkExistingPermission,
    ensureCameraPermission,
  };
}
