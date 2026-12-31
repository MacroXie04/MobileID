<template>
  <div class="auth-container">
    <!-- Decorative Background -->
    <div class="auth-background">
      <div class="shape shape-1"></div>
      <div class="shape shape-2"></div>
      <div class="shape shape-3"></div>
    </div>

    <!-- Main Content -->
    <main class="auth-main">
      <div class="auth-card md-card md-rounded-xl">
        <!-- Registration Form -->
        <form class="auth-form" novalidate @submit.prevent="handleSubmit">
          <!-- Avatar Upload Section -->
          <div class="avatar-section">
            <div
              class="avatar-upload-wrapper md-flex md-items-center md-gap-4 md-p-3 md-rounded-lg"
            >
              <div class="avatar-container" @click="selectImage">
                <img :src="getAvatarSrc()" alt="Profile" class="avatar-image" />
                <div class="avatar-overlay">
                  <md-icon>photo_camera</md-icon>
                </div>
              </div>
              <div class="avatar-text">
                <p class="md-typescale-label-large md-m-0">Profile Photo</p>
                <p class="md-typescale-body-small md-m-0 md-mt-1">Optional • Click to upload</p>
              </div>
            </div>
            <input
              ref="fileInput"
              accept="image/jpeg,image/jpg,image/png"
              class="hidden-input"
              type="file"
              @change="handleFileSelect"
            />
            <transition name="slide-up">
              <div v-if="errors.user_profile_img" class="md-banner md-banner-error md-mt-2">
                <md-icon>error</md-icon>
                <span>{{ errors.user_profile_img[0] || errors.user_profile_img }}</span>
              </div>
            </transition>
          </div>

          <RegisterAccountForm
            v-model:show-password1="showPassword1"
            v-model:show-password2="showPassword2"
            :form-data="formData"
            :errors="errors"
            :loading="loading"
            @validate="validateField"
            @clear="clearError"
            @update:field="updateFormField"
            @submit="handleSubmit"
          />
        </form>

        <!-- Login Link -->
        <div class="auth-footer">
          <md-divider></md-divider>
          <p class="md-typescale-body-medium footer-text">
            Already have an account?
            <router-link class="auth-link" to="/login">Sign in instead</router-link>
          </p>
          <p class="md-typescale-body-small footer-text privacy-link">
            <router-link to="/privacy" class="privacy-link-text">Privacy Policy</router-link>
          </p>
        </div>
      </div>
    </main>
  </div>

  <!-- Cropper Dialog -->
  <md-dialog
    ref="cropperDialog"
    :open="showCropper"
    class="cropper-dialog"
    @close="handleDialogClose"
  >
    <div slot="headline">
      <md-icon>crop</md-icon>
      Crop Your Photo
    </div>
    <form slot="content" class="cropper-content" method="dialog">
      <div class="cropper-main">
        <div ref="cropperContainer" class="cropper-container">
          <img
            v-show="!cropperLoading"
            ref="cropperImage"
            alt="Image to crop"
            class="cropper-image"
          />
          <div v-if="cropperLoading" class="cropper-loading">
            <md-circular-progress indeterminate></md-circular-progress>
            <p class="md-typescale-body-medium">Loading image...</p>
          </div>
        </div>
        <div class="cropper-sidebar">
          <div class="cropper-preview-section">
            <h3 class="md-typescale-title-small">Preview</h3>
            <div ref="cropperPreview" class="cropper-preview"></div>
            <p class="md-typescale-body-small preview-text">Final result (128×128)</p>
          </div>

          <div class="cropper-controls">
            <h3 class="md-typescale-title-small">Controls</h3>

            <!-- Zoom Controls -->
            <div class="control-group">
              <label class="md-typescale-body-small">Zoom</label>
              <div class="zoom-controls">
                <md-icon-button :disabled="cropperLoading" @click="zoomOut">
                  <md-icon>zoom_out</md-icon>
                </md-icon-button>
                <input
                  v-model="zoomLevel"
                  :disabled="cropperLoading"
                  class="zoom-slider"
                  max="3"
                  min="0.1"
                  step="0.1"
                  type="range"
                  @input="handleZoomChange"
                />
                <md-icon-button :disabled="cropperLoading" @click="zoomIn">
                  <md-icon>zoom_in</md-icon>
                </md-icon-button>
              </div>
              <div class="zoom-value md-typescale-body-small">
                {{ Math.round(zoomLevel * 100) }}%
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="cropper-tips md-typescale-body-small">
        <md-icon>info</md-icon>
        <span class="tips-desktop"
          >Drag to move • Scroll to zoom • Drag corners to resize crop area</span
        >
        <span class="tips-mobile">Drag to move • Pinch to zoom • Drag corners to resize</span>
      </div>
    </form>
    <div slot="actions">
      <div>
        <md-text-button @click="cancelCrop">Cancel</md-text-button>
        <md-text-button :disabled="cropperLoading" @click="resetCrop">
          <md-icon slot="icon">refresh</md-icon>
          Reset
        </md-text-button>
        <md-filled-button :disabled="cropperLoading || applyingCrop" @click="applyCrop">
          <md-circular-progress v-if="applyingCrop" indeterminate></md-circular-progress>
          <md-icon v-if="!applyingCrop" slot="icon">check</md-icon>
          {{ applyingCrop ? 'Processing...' : 'Apply' }}
        </md-filled-button>
      </div>
    </div>
  </md-dialog>
</template>

<script setup lang="ts">
import RegisterAccountForm from './RegisterAccountForm.vue';
import { useRegisterViewSetup } from './RegisterView.setup';

const {
  fileInput,
  cropperDialog,
  cropperImage,
  cropperPreview,
  loading,
  formData,
  showPassword1,
  showPassword2,
  errors,
  showCropper,
  cropperLoading,
  applyingCrop,
  zoomLevel,
  getAvatarSrc,
  selectImage,
  handleFileSelect,
  clearError,
  validateField,
  updateFormField,
  handleSubmit,
  zoomIn,
  zoomOut,
  handleZoomChange,
  applyCrop,
  cancelCrop,
  resetCrop,
  handleDialogClose,
} = useRegisterViewSetup();
</script>
