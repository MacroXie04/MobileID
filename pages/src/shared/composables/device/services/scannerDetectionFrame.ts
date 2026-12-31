import type { Ref } from 'vue';
import type { DetectedObject, ObjectDetection } from '@tensorflow-models/coco-ssd';
import { logger } from '@shared/utils/services/logger';
import {
  CONSECUTIVE_DETECTIONS_REQUIRED,
  DETECTION_COOLDOWN_MS,
  drawDetections,
  relevantDetections,
} from './scannerDetectionUtils';

interface FrameDetectorContext {
  model: Ref<ObjectDetection | null>;
  videoRef: Ref<HTMLVideoElement | null>;
  canvasRef: Ref<HTMLCanvasElement | null>;
  isDetectionActive: Ref<boolean>;
  detectedObjects: Ref<DetectedObject[]>;
  lastDetectionTime: Ref<number | null>;
  detectionStatus: Ref<string>;
  animationFrameId: Ref<number | null>;
  onDetected?: (objects: DetectedObject[]) => void;
}

export function createFrameDetector(context: FrameDetectorContext) {
  let detectionCooldown = false;
  let consecutiveDetectionCount = 0;
  let lastDetectedClass: string | null = null;

  function resetTracking() {
    context.detectedObjects.value = [];
    consecutiveDetectionCount = 0;
    lastDetectedClass = null;
  }

  function updateTracking(objects: DetectedObject[]) {
    if (!objects.length) {
      consecutiveDetectionCount = 0;
      lastDetectedClass = null;
      return;
    }
    const best = objects.reduce((a, b) => (a.score > b.score ? a : b));
    if (best.class === lastDetectedClass) consecutiveDetectionCount++;
    else {
      consecutiveDetectionCount = 1;
      lastDetectedClass = best.class;
    }
  }

  function notifyIfStable(objects: DetectedObject[]) {
    if (
      !objects.length ||
      detectionCooldown ||
      consecutiveDetectionCount < CONSECUTIVE_DETECTIONS_REQUIRED
    ) {
      return;
    }
    detectionCooldown = true;
    context.lastDetectionTime.value = Date.now();
    const best = objects.reduce((a, b) => (a.score > b.score ? a : b));
    context.detectionStatus.value = `Scanner detected (${Math.round(best.score * 100)}% confidence)`;
    logger.debug('Scanner detection triggered:', {
      class: best.class,
      confidence: best.score,
      consecutiveFrames: consecutiveDetectionCount,
    });
    context.onDetected?.(objects);
    consecutiveDetectionCount = 0;
    lastDetectedClass = null;
    setTimeout(() => {
      detectionCooldown = false;
    }, DETECTION_COOLDOWN_MS);
  }

  function scheduleNext() {
    if (context.isDetectionActive.value) {
      context.animationFrameId.value = requestAnimationFrame(detectFrame);
    }
  }

  async function detectFrame() {
    if (!context.model.value || !context.videoRef.value || !context.isDetectionActive.value) {
      return;
    }
    try {
      const video = context.videoRef.value;
      if (video.readyState !== 4) {
        scheduleNext();
        return;
      }
      const predictions = await context.model.value.detect(video);
      const objects = relevantDetections(predictions, video);
      context.detectedObjects.value = objects;
      if (context.canvasRef.value && objects.length) {
        drawDetections(objects, context.canvasRef, context.videoRef);
      }
      updateTracking(objects);
      notifyIfStable(objects);
      scheduleNext();
    } catch (error) {
      logger.error('Detection error:', error);
      scheduleNext();
    }
  }

  return { detectFrame, resetTracking };
}
