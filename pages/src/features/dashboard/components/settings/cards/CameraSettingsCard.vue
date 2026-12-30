<template>
  <section class="dashboard-card camera-settings-card md-mb-6">
    <div class="card-header">
      <div class="header-icon-wrapper">
        <md-icon>sensors</md-icon>
      </div>
      <div class="header-text">
        <h2 class="md-typescale-headline-small">Scanner Detection</h2>
      </div>
    </div>

    <div class="settings-content">
      <!-- Camera Permission Required Banner -->
      <CameraPermissionBanner
        v-if="!hasCameraPermission"
        title="Camera Permission Required"
        description="Grant camera access to enable scanner detection"
        :is-requesting="isRequestingPermission"
        @request="requestCameraPermission"
      />

      <!-- Camera Preview Section (moved above settings) -->
      <div v-if="scannerDetectionEnabled && hasCameraPermission" class="camera-preview-section">
        <div class="section-header">
          <md-icon>preview</md-icon>
          <span>Detection</span>
        </div>

        <!-- Camera Preview -->
        <div class="camera-wrapper" :class="{ active: isDetectionActive }">
          <video ref="videoElement" class="camera-video" autoplay playsinline muted></video>
          <canvas ref="detectionCanvas" class="detection-canvas"></canvas>

          <!-- Status Badge -->
          <div class="status-overlay">
            <div class="status-badge" :class="statusClass">
              <md-icon>{{ statusIcon }}</md-icon>
              <span>{{ detectionStatus }}</span>
            </div>
          </div>

          <!-- Detected Objects -->
          <div v-if="detectedObjects.length > 0" class="detected-list">
            <div v-for="obj in detectedObjects" :key="obj.class" class="detected-tag">
              <md-icon>sensors</md-icon>
              <span>{{ obj.class }} {{ Math.round(obj.score * 100) }}%</span>
            </div>
          </div>
        </div>

        <!-- Controls -->
        <div class="camera-controls">
          <md-filled-tonal-button :disabled="isModelLoading" @click="toggleDetection">
            <md-icon slot="icon">{{ isDetectionActive ? 'stop' : 'play_arrow' }}</md-icon>
            {{ isDetectionActive ? 'Stop' : 'Start Test' }}
          </md-filled-tonal-button>
        </div>

        <!-- Loading -->
        <div v-if="isModelLoading" class="model-loading">
          <md-circular-progress indeterminate></md-circular-progress>
          <span>Loading AI model...</span>
        </div>

        <!-- Info Hint -->
        <div class="info-hint">
          <md-icon>info</md-icon>
          <span>Detection runs automatically at barcode display page</span>
        </div>
      </div>

      <!-- Scanner Detection Settings -->
      <ScannerDetectionSettingsList
        :scanner-detection-enabled="scannerDetectionEnabled"
        :has-camera-permission="hasCameraPermission"
        :cameras="cameras"
        :selected-camera-id="selectedCameraId"
        @update-scanner-detection="(val) => $emit('update-scanner-detection', val)"
        @camera-change="handleCameraChangeId"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import CameraPermissionBanner from '@dashboard/components/shared/CameraPermissionBanner.vue';
import ScannerDetectionSettingsList from '../camera/ScannerDetectionSettingsList.vue';
import {
  propsDefinition,
  emitsDefinition,
  useCameraSettingsCardSetup,
} from './CameraSettingsCard.setup';

const props = defineProps(propsDefinition);
defineEmits(emitsDefinition);

const {
  videoElement,
  detectionCanvas,
  isRequestingPermission,
  isDetectionActive,
  isModelLoading,
  detectionStatus,
  cameras,
  selectedCameraId,
  detectedObjects,
  hasCameraPermission,
  requestCameraPermission,
  toggleDetection,
  handleCameraChangeId,
  statusClass,
  statusIcon,
} = useCameraSettingsCardSetup({ props });
</script>

<style src="../styles/CameraSettingsCard.css"></style>
