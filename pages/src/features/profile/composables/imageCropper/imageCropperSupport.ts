import { logger } from '@shared/utils/services/logger';
import type Cropper from 'cropperjs';

export type CropperInstance = Cropper;
export type CropperConstructor = new (
  element: HTMLImageElement,
  options: Record<string, unknown>
) => CropperInstance;

let cropperModulePromise: Promise<CropperConstructor> | null = null;

export function loadCropperModule() {
  if (!cropperModulePromise) {
    cropperModulePromise = Promise.all([import('cropperjs'), import('cropperjs/dist/cropper.css')])
      .then(([mod]) => mod.default as CropperConstructor)
      .catch((error) => {
        cropperModulePromise = null;
        throw error;
      });
  }
  return cropperModulePromise;
}

export function createCropperOptions(
  isMobile: boolean,
  advanced: boolean,
  ready: () => void,
  onCrop: () => void
) {
  return {
    aspectRatio: 1,
    viewMode: 2,
    dragMode: 'move',
    autoCropArea: isMobile ? 0.9 : 0.8,
    restore: false,
    guides: !isMobile,
    center: true,
    highlight: false,
    cropBoxMovable: true,
    cropBoxResizable: true,
    toggleDragModeOnDblclick: !isMobile,
    minContainerWidth: isMobile ? 280 : 300,
    minContainerHeight: isMobile ? 280 : 300,
    minCropBoxWidth: isMobile ? 80 : 100,
    minCropBoxHeight: isMobile ? 80 : 100,
    responsive: true,
    checkOrientation: false,
    modal: true,
    background: true,
    scalable: true,
    zoomable: true,
    wheelZoomRatio: isMobile ? 0.05 : 0.1,
    ready,
    crop: advanced ? onCrop : null,
  };
}

export function updateCropperPreview(
  cropper: CropperInstance | null,
  preview: HTMLElement | null,
  targetWidth: number,
  targetHeight: number
) {
  if (!cropper || !preview) return;
  try {
    const canvas = cropper.getCroppedCanvas({
      width: targetWidth,
      height: targetHeight,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
    });
    const previewImg = document.createElement('img');
    previewImg.src = canvas.toDataURL();
    previewImg.style.width = '100%';
    previewImg.style.height = '100%';
    previewImg.style.objectFit = 'cover';
    previewImg.style.borderRadius = '50%';
    preview.innerHTML = '';
    preview.appendChild(previewImg);
  } catch (error) {
    logger.error('Failed to update preview:', error);
  }
}
