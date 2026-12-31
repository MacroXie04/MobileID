import type { Ref } from 'vue';
import { logger } from '@shared/utils/services/logger';
import type { useCameraPermission } from './useCameraPermission';

type RequestPermission = ReturnType<typeof useCameraPermission>['ensureCameraPermission'];

export async function ensureScannerCameraPermission(
  requestPermission: RequestPermission,
  preferFrontCamera: boolean,
  stream: Ref<MediaStream | null>,
  detectionStatus: Ref<string>
) {
  const result = await requestPermission({
    facingMode: preferFrontCamera ? 'user' : 'environment',
  });
  if (!result.granted) {
    detectionStatus.value = result.error || 'Camera permission denied';
    return false;
  }
  stream.value = result.stream;
  return true;
}

export async function setupScannerCameras(
  cameras: Ref<MediaDeviceInfo[]>,
  selectedCameraId: Ref<string | null>,
  preferFrontCamera: boolean,
  detectionStatus: Ref<string>
) {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevices = devices.filter((device) => device.kind === 'videoinput');
    cameras.value = videoDevices;
    if (!videoDevices.length) {
      detectionStatus.value = 'No cameras found';
      return false;
    }
    const preferredLabels = preferFrontCamera
      ? ['front', 'user', 'facetime']
      : ['back', 'environment'];
    const preferred = videoDevices.find((device) => {
      const label = device.label.toLowerCase();
      return preferredLabels.some((part) => label.includes(part));
    });
    selectedCameraId.value = preferred?.deviceId || videoDevices[0].deviceId;
    return true;
  } catch (error) {
    logger.error('Failed to enumerate cameras:', error);
    return false;
  }
}

export async function startScannerCamera(
  stream: Ref<MediaStream | null>,
  videoRef: Ref<HTMLVideoElement | null>,
  selectedCameraId: Ref<string | null>,
  preferFrontCamera: boolean,
  detectionStatus: Ref<string>
) {
  try {
    stream.value?.getTracks().forEach((track) => track.stop());
    const constraints = {
      video: selectedCameraId.value
        ? { deviceId: { exact: selectedCameraId.value } }
        : { facingMode: preferFrontCamera ? 'user' : 'environment' },
    };
    stream.value = await navigator.mediaDevices.getUserMedia(constraints);
    if (videoRef.value) {
      videoRef.value.srcObject = stream.value;
      await videoRef.value.play();
    }
    return true;
  } catch (error) {
    logger.error('Failed to start camera:', error);
    detectionStatus.value = 'Failed to start camera';
    return false;
  }
}

export function stopScannerCamera(
  stream: Ref<MediaStream | null>,
  videoRef: Ref<HTMLVideoElement | null>
) {
  stream.value?.getTracks().forEach((track) => track.stop());
  stream.value = null;
  if (videoRef.value) videoRef.value.srcObject = null;
}
