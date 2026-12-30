<template>
  <section class="dashboard-card profile-tab-card">
    <div class="card-header">
      <div class="header-icon-wrapper">
        <md-icon>account_circle</md-icon>
      </div>
      <div class="header-text">
        <h2 class="md-typescale-headline-small md-m-0">Profile</h2>
      </div>
      <transition name="fade">
        <div v-if="autoSaving" class="save-indicator md-flex md-items-center md-gap-2 md-ml-auto">
          <md-circular-progress indeterminate></md-circular-progress>
          <span class="md-typescale-body-small">Saving...</span>
        </div>
      </transition>
    </div>

    <form class="profile-tab-form" novalidate @submit.prevent="handleSubmit">
      <div class="profile-tab-grid">
        <div class="profile-panel">
          <div class="section-heading">
            <div class="section-title">
              <md-icon>photo_camera</md-icon>
              <div>
                <p class="md-typescale-title-small md-m-0">Profile Photo</p>
              </div>
            </div>
          </div>

          <div class="avatar-upload-container md-flex md-items-center md-gap-6">
            <div class="avatar-wrapper md-avatar-xl" @click="selectImage">
              <img :src="getAvatarSrc()" alt="Profile" class="avatar-image" />
              <div class="avatar-overlay">
                <md-icon>photo_camera</md-icon>
                <span class="md-typescale-label-medium">Change Photo</span>
              </div>
            </div>

            <div class="avatar-info">
              <p class="md-typescale-body-medium md-m-0">Click to upload a new profile photo</p>
              <p class="md-typescale-body-small md-m-0 md-mt-1">
                Recommended: Square image for best fit across the dashboard.
              </p>
            </div>
          </div>

          <input
            ref="fileInput"
            accept="image/jpeg,image/jpg,image/png"
            class="hidden-input"
            type="file"
            @change="handleFileSelect"
          />

          <transition name="fade">
            <div v-if="errors.user_profile_img" class="md-banner md-banner-error md-mt-4">
              <md-icon>error</md-icon>
              <span>{{ errors.user_profile_img }}</span>
            </div>
          </transition>
        </div>

        <div class="profile-panel">
          <div class="section-heading">
            <div class="section-title">
              <md-icon>badge</md-icon>
              <div>
                <p class="md-typescale-title-small md-m-0">Personal Information</p>
              </div>
            </div>
          </div>

          <div class="md-form-field profile-inputs">
            <md-outlined-text-field
              v-model="formData.name"
              :error="!!errors.name"
              :error-text="errors.name"
              :disabled="loading"
              label="Full Name"
              @input="handleFieldChange('name')"
              @keyup.enter="!loading && handleSubmit()"
            >
              <md-icon slot="leading-icon">badge</md-icon>
            </md-outlined-text-field>

            <md-outlined-text-field
              v-model="formData.information_id"
              :error="!!errors.information_id"
              :error-text="errors.information_id"
              :disabled="loading"
              label="Information ID"
              @input="handleFieldChange('information_id')"
              @keyup.enter="!loading && handleSubmit()"
            >
              <md-icon slot="leading-icon">fingerprint</md-icon>
            </md-outlined-text-field>
          </div>
        </div>
      </div>

      <transition name="fade">
        <div v-if="errors.general" class="md-banner md-banner-error profile-error-banner md-mt-4">
          <md-icon>error_outline</md-icon>
          <span class="md-typescale-body-medium">{{ errors.general }}</span>
        </div>
      </transition>
    </form>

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
        <div ref="cropperContainer" class="cropper-container md-rounded-lg">
          <img ref="cropperImage" alt="Image to crop" class="cropper-image" />
        </div>
        <div
          class="cropper-tips md-typescale-body-small md-p-4 md-mt-4 md-rounded-lg md-text-center"
        >
          Drag to reposition • Scroll to zoom • Double-click to reset
        </div>
      </form>
      <div slot="actions">
        <md-text-button @click="cancelCrop">Cancel</md-text-button>
        <md-text-button @click="resetCrop">
          <md-icon slot="icon">refresh</md-icon>
          Reset
        </md-text-button>
        <md-filled-button @click="applyCrop">
          <md-icon slot="icon">check</md-icon>
          Apply
        </md-filled-button>
      </div>
    </md-dialog>
  </section>
</template>

<script setup lang="ts">
import { useProfileEditLogic } from '@profile';
import '@profile/styles/profile.css';

const {
  fileInput,
  cropperDialog,
  loading,
  formData,
  errors,
  cropperImage,
  showCropper,
  autoSaving,
  getAvatarSrc,
  selectImage,
  handleFileSelect,
  applyCrop,
  cancelCrop,
  handleDialogClose,
  handleFieldChange,
  handleSubmit,
  resetCrop,
} = useProfileEditLogic({ redirectOnSubmit: false });
</script>

<style src="../styles/ProfileTabCard.css"></style>
