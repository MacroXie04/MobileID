import { onMounted, watch } from 'vue';
import type { Ref } from 'vue';

interface DetectionLifecycleOptions {
  props: { scannerDetectionEnabled?: boolean; preferFrontCamera?: boolean };
  isDetectionActive: Ref<boolean>;
  ensureCameraPermission: () => Promise<boolean>;
  startDetection: () => Promise<boolean>;
  stopDetection: () => void;
}

export function useBarcodeDetectionLifecycle(options: DetectionLifecycleOptions) {
  const { props, isDetectionActive, startDetection, stopDetection } = options;

  async function initDetection() {
    if (props.scannerDetectionEnabled && (await options.ensureCameraPermission())) {
      await startDetection();
    }
  }

  watch(
    () => props.scannerDetectionEnabled,
    async (enabled) => {
      if (enabled) await initDetection();
      else if (isDetectionActive.value) stopDetection();
    }
  );

  watch(
    () => props.preferFrontCamera,
    async () => {
      if (isDetectionActive.value) {
        stopDetection();
        await startDetection();
      }
    }
  );

  onMounted(() => {
    if (props.scannerDetectionEnabled) {
      setTimeout(() => initDetection(), 500);
    }
  });

  return { initDetection };
}
