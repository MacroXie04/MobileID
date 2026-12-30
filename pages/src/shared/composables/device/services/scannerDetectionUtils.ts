import type { DetectedObject } from '@tensorflow-models/coco-ssd';
import type { Ref } from 'vue';
import { logger } from '@shared/utils/services/logger';

export const DETECTION_COOLDOWN_MS = 2500;
export const CONFIDENCE_THRESHOLD = 0.55;
export const CONSECUTIVE_DETECTIONS_REQUIRED = 2;
const MIN_OBJECT_SIZE_RATIO = 0.02;
const MAX_OBJECT_SIZE_RATIO = 0.6;
const MIN_ASPECT_RATIO = 0.2;
const MAX_ASPECT_RATIO = 5.0;
const SCANNER_RELATED_OBJECTS = ['cell phone'];

export function isValidObject(detection: DetectedObject, video: HTMLVideoElement) {
  const [, , width, height] = detection.bbox;
  const sizeRatio = (width * height) / (video.videoWidth * video.videoHeight);
  if (sizeRatio < MIN_OBJECT_SIZE_RATIO || sizeRatio > MAX_OBJECT_SIZE_RATIO) return false;
  const aspectRatio = width / height;
  if (aspectRatio < MIN_ASPECT_RATIO || aspectRatio > MAX_ASPECT_RATIO) {
    logger.debug(
      `Object rejected: aspect ratio ${aspectRatio.toFixed(2)} out of range [${MIN_ASPECT_RATIO}, ${MAX_ASPECT_RATIO}]`
    );
    return false;
  }
  return true;
}

export function relevantDetections(predictions: DetectedObject[], video: HTMLVideoElement) {
  return predictions.filter(
    (item) =>
      item.score >= CONFIDENCE_THRESHOLD &&
      SCANNER_RELATED_OBJECTS.includes(item.class) &&
      isValidObject(item, video)
  );
}

export function drawDetections(
  detections: DetectedObject[],
  canvasRef: Ref<HTMLCanvasElement | null>,
  videoRef: Ref<HTMLVideoElement | null>
) {
  const canvas = canvasRef.value;
  const video = videoRef.value;
  if (!canvas || !video) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  detections.forEach((detection) => {
    const [x, y, width, height] = detection.bbox;
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    ctx.fillStyle = '#00ff00';
    ctx.font = '16px sans-serif';
    ctx.fillText(`${detection.class} (${Math.round(detection.score * 100)}%)`, x, y - 5);
  });
}
