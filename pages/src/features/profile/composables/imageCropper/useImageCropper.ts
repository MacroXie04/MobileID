import { nextTick, onUnmounted, ref } from 'vue';
import { logger } from '@shared/utils/services/logger';
import type { ImageCropperOptions } from '@profile/types/profile';
import { applyCroppedImage } from './cropImage';
import {
  createCropperOptions,
  loadCropperModule,
  updateCropperPreview,
  type CropperInstance,
} from './imageCropperSupport';

/**
 * Composable for handling image cropping functionality
 * @param {Object} options - Configuration options
 * @param {number} options.targetWidth - Target width for cropped image (default: 128)
 * @param {number} options.targetHeight - Target height for cropped image (default: 128)
 * @param {number} options.quality - JPEG quality 0-1 (default: 0.7)
 * @param {boolean} options.enableAdvancedControls - Enable zoom controls and preview (default: false)
 * @returns {Object} Cropper functions and state
 */
export function useImageCropper(options: ImageCropperOptions = {}) {
  const {
    targetWidth = 128,
    targetHeight = 128,
    quality = 0.7,
    enableAdvancedControls = false,
  } = options;

  // Refs
  const cropperImage = ref<HTMLImageElement | null>(null);
  const cropperPreview = ref<HTMLElement | null>(null);
  const cropper = ref<CropperInstance | null>(null);
  const showCropper = ref(false);
  const tempImageUrl = ref('');
  const cropperLoading = ref(false);
  const applyingCrop = ref(false);
  const zoomLevel = ref(1);

  /**
   * Initialize cropper with an image URL
   * @param {string} imageUrl - URL of the image to crop
   */
  async function initializeCropper(imageUrl: string) {
    showCropper.value = true;
    cropperLoading.value = true;
    tempImageUrl.value = imageUrl;

    const [Cropper] = await Promise.all([loadCropperModule(), nextTick()]);

    if (!cropperImage.value || !tempImageUrl.value) return;

    // Destroy previous cropper instance
    if (cropper.value) {
      cropper.value.destroy();
      cropper.value = null;
    }

    // Load image and initialize cropper
    cropperImage.value.onload = () => {
      try {
        const isMobile = window.innerWidth <= 640;

        cropper.value = new Cropper(
          cropperImage.value,
          createCropperOptions(
            isMobile,
            enableAdvancedControls,
            () => {
              if (enableAdvancedControls) updatePreview();
              cropperLoading.value = false;
            },
            updatePreview
          )
        );

        zoomLevel.value = 1;
      } catch (error) {
        logger.error('Failed to initialize cropper:', error);
        cropperLoading.value = false;
      }
    };

    cropperImage.value.onerror = () => {
      logger.error('Failed to load image');
      cropperLoading.value = false;
    };

    cropperImage.value.src = tempImageUrl.value;
  }

  function updatePreview() {
    updateCropperPreview(cropper.value, cropperPreview.value, targetWidth, targetHeight);
  }

  /**
   * Reset crop to original state
   */
  function resetCrop() {
    if (cropper.value) {
      cropper.value.reset();
      cropper.value.setDragMode('move');
      zoomLevel.value = 1;
      if (enableAdvancedControls) {
        updatePreview();
      }
    }
  }

  /**
   * Zoom in on the image
   */
  function zoomIn() {
    if (cropper.value && zoomLevel.value < 3) {
      zoomLevel.value = Math.min(3, zoomLevel.value + 0.2);
      cropper.value.zoomTo(zoomLevel.value);
    }
  }

  /**
   * Zoom out on the image
   */
  function zoomOut() {
    if (cropper.value && zoomLevel.value > 0.1) {
      zoomLevel.value = Math.max(0.1, zoomLevel.value - 0.2);
      cropper.value.zoomTo(zoomLevel.value);
    }
  }

  /**
   * Handle zoom level changes from slider
   */
  function handleZoomChange() {
    if (cropper.value) {
      cropper.value.zoomTo(Number(zoomLevel.value));
    }
  }

  function applyCrop({ maxBase64Length = 30000 }: { maxBase64Length?: number } = {}) {
    return applyCroppedImage(cropper.value, applyingCrop, {
      targetWidth,
      targetHeight,
      quality,
      maxBase64Length,
    });
  }

  /**
   * Close and cleanup cropper
   */
  function closeCropper() {
    showCropper.value = false;

    if (cropper.value) {
      cropper.value.destroy();
      cropper.value = null;
    }

    if (tempImageUrl.value) {
      URL.revokeObjectURL(tempImageUrl.value);
      tempImageUrl.value = '';
    }
  }

  // Cleanup on unmount
  onUnmounted(() => {
    if (cropper.value) {
      cropper.value.destroy();
    }
    if (tempImageUrl.value) {
      URL.revokeObjectURL(tempImageUrl.value);
    }
  });

  return {
    // Refs
    cropperImage,
    cropperPreview,
    showCropper,
    cropperLoading,
    applyingCrop,
    zoomLevel,

    // Methods
    initializeCropper,
    updatePreview,
    resetCrop,
    zoomIn,
    zoomOut,
    handleZoomChange,
    applyCrop,
    closeCropper,
  };
}
