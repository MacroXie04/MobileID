import type { Ref } from 'vue';
import { logger } from '@shared/utils/services/logger';
import type { CropperInstance } from './imageCropperSupport';

interface CropOptions {
  targetWidth: number;
  targetHeight: number;
  quality: number;
  maxBase64Length: number;
}

function toBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

async function toBase64(blob: Blob) {
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
    reader.readAsDataURL(blob);
  });
}

function result(blob: Blob, base64: string) {
  return {
    file: new File([blob], 'avatar.jpg', { type: 'image/jpeg' }),
    blob,
    base64,
    previewUrl: URL.createObjectURL(blob),
  };
}

export async function applyCroppedImage(
  cropper: CropperInstance | null,
  applyingCrop: Ref<boolean>,
  options: CropOptions
) {
  if (!cropper || applyingCrop.value) return null;
  applyingCrop.value = true;
  try {
    const canvas = cropper.getCroppedCanvas({
      width: options.targetWidth,
      height: options.targetHeight,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'medium',
    });
    const blob = await toBlob(canvas, options.quality);
    if (!blob) throw new Error('Failed to create blob from canvas');
    let base64 = await toBase64(blob);
    if (base64.length <= options.maxBase64Length) return result(blob, base64);

    logger.warn('Image too large, reducing quality further...');
    const smallerCanvas = cropper.getCroppedCanvas({
      width: Math.floor(options.targetWidth * 0.75),
      height: Math.floor(options.targetHeight * 0.75),
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'low',
    });
    const smallerBlob = await toBlob(smallerCanvas, options.quality * 0.7);
    if (!smallerBlob) throw new Error('Failed to create compressed blob from canvas');
    base64 = await toBase64(smallerBlob);
    if (base64.length > options.maxBase64Length) {
      throw new Error('Image is too large even after compression. Please try a smaller image.');
    }
    return result(smallerBlob, base64);
  } catch (error) {
    logger.error('Failed to apply crop:', error);
    throw error;
  } finally {
    applyingCrop.value = false;
  }
}
