import { ref } from 'vue';
import type { Ref } from 'vue';
import { avatarPlaceholder, useImageCropper, validateImageFile } from '@profile';
import { logger } from '@shared/utils/services/logger';

interface RegisterAvatarFormData {
  username: string;
  name: string;
  password1: string;
  password2: string;
  user_profile_img_base64: string;
}

interface RegisterAvatarDeps {
  errors: Record<string, string | string[]>;
  formData: Ref<RegisterAvatarFormData>;
}

export function useRegisterAvatar({ errors, formData }: RegisterAvatarDeps) {
  const fileInput = ref<HTMLInputElement | null>(null);
  const cropperDialog = ref<HTMLElement | null>(null);
  const avatarFile = ref<File | null>(null);
  const avatarPreviewUrl = ref('');

  const {
    cropperImage,
    cropperPreview,
    showCropper,
    cropperLoading,
    applyingCrop,
    zoomLevel,
    initializeCropper,
    resetCrop,
    zoomIn,
    zoomOut,
    handleZoomChange,
    applyCrop: applyCropBase,
    closeCropper,
  } = useImageCropper({
    targetWidth: 128,
    targetHeight: 128,
    quality: 0.7,
    enableAdvancedControls: true,
  });

  const getAvatarSrc = () => {
    return avatarPreviewUrl.value || avatarPlaceholder;
  };

  const selectImage = () => {
    fileInput.value?.click();
  };

  const handleFileSelect = async (event: Event) => {
    const file = (event.target as HTMLInputElement | null)?.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.success) {
      errors.user_profile_img = [validation.error];
      if (fileInput.value) fileInput.value.value = '';
      return;
    }

    delete errors.user_profile_img;

    const tempUrl = URL.createObjectURL(file);
    await initializeCropper(tempUrl);
  };

  const applyCrop = async () => {
    try {
      const result = await applyCropBase({ maxBase64Length: 30000 });

      if (result) {
        avatarFile.value = result.file;
        formData.value.user_profile_img_base64 = result.base64;

        if (avatarPreviewUrl.value) {
          URL.revokeObjectURL(avatarPreviewUrl.value);
        }
        avatarPreviewUrl.value = result.previewUrl;
      }

      closeCropper();
      if (fileInput.value) fileInput.value.value = '';
    } catch (error) {
      logger.error('Failed to apply crop:', error);
      errors.user_profile_img = ['Failed to process image. Please try again.'];
    }
  };

  const cancelCrop = () => {
    closeCropper();
    if (fileInput.value) fileInput.value.value = '';
  };

  const handleDialogClose = () => {
    closeCropper();
    if (fileInput.value) fileInput.value.value = '';
  };

  const cleanupAvatarPreview = () => {
    if (avatarPreviewUrl.value) {
      URL.revokeObjectURL(avatarPreviewUrl.value);
    }
  };

  return {
    fileInput,
    cropperDialog,
    cropperImage,
    cropperPreview,
    showCropper,
    cropperLoading,
    applyingCrop,
    zoomLevel,
    getAvatarSrc,
    selectImage,
    handleFileSelect,
    applyCrop,
    cancelCrop,
    resetCrop,
    handleDialogClose,
    zoomIn,
    zoomOut,
    handleZoomChange,
    cleanupAvatarPreview,
  };
}
