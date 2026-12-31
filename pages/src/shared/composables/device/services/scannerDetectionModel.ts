import type { Ref } from 'vue';
import type { ObjectDetection } from '@tensorflow-models/coco-ssd';
import { logger } from '@shared/utils/services/logger';

export async function loadScannerModel(
  model: Ref<ObjectDetection | null>,
  isModelLoading: Ref<boolean>,
  isModelLoaded: Ref<boolean>,
  detectionStatus: Ref<string>,
  onError?: (error: unknown) => void
) {
  if (model.value || isModelLoading.value) return;
  try {
    isModelLoading.value = true;
    detectionStatus.value = 'Loading AI model...';
    const [tf, cocoSsd] = await Promise.all([
      import('@tensorflow/tfjs'),
      import('@tensorflow-models/coco-ssd'),
    ]);
    await tf.setBackend('webgl');
    await tf.ready();
    model.value = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
    isModelLoaded.value = true;
    detectionStatus.value = 'AI model loaded';
    logger.debug('COCO-SSD model loaded successfully');
  } catch (error) {
    logger.error('Failed to load COCO-SSD model:', error);
    detectionStatus.value = 'Failed to load AI model';
    onError?.(error);
  } finally {
    isModelLoading.value = false;
  }
}
