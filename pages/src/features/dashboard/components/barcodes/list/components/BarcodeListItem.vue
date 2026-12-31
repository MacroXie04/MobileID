<template>
  <article
    :class="{
      'is-active': isActive,
      'is-shared': !barcode.is_owned_by_current_user,
    }"
    class="barcode-card"
  >
    <!-- Card Header: Icon + Title + Status -->
    <div class="barcode-card-header">
      <div class="barcode-type-icon">
        <md-icon aria-hidden="true">{{ iconForType(barcode.barcode_type) }}</md-icon>
      </div>
      <div class="barcode-header-content">
        <div class="barcode-title-row">
          <h3 class="barcode-title">{{ getBarcodeDisplayTitle(barcode.barcode_type) }}</h3>
          <span class="barcode-type-label">{{ getBarcodeTypeLabel(barcode.barcode_type) }}</span>
        </div>
        <p class="barcode-id">{{ getBarcodeDisplayId(barcode) }}</p>
      </div>
      <!-- Active Badge -->
      <div v-if="isActive" class="active-badge">
        <md-icon>check_circle</md-icon>
        <span>Active</span>
      </div>
    </div>

    <!-- Owner & Share Info -->
    <div
      v-if="
        barcode.owner ||
        !barcode.is_owned_by_current_user ||
        (barcode.barcode_type === 'DynamicBarcode' && barcode.has_profile_addon)
      "
      class="barcode-meta"
    >
      <md-assist-chip v-if="barcode.owner" has-icon>
        <md-icon slot="icon">person</md-icon>
        {{ barcode.owner }}
      </md-assist-chip>
      <md-assist-chip v-if="!barcode.is_owned_by_current_user" has-icon>
        <md-icon slot="icon">group</md-icon>
        Shared with you
      </md-assist-chip>
      <md-assist-chip
        v-if="barcode.barcode_type === 'DynamicBarcode' && barcode.has_profile_addon"
        :title="getProfileTooltip(barcode)"
        has-icon
      >
        <md-icon slot="icon">{{
          barcode.profile_info?.has_avatar ? 'account_circle' : 'badge'
        }}</md-icon>
        {{ getProfileLabel(barcode) }}
      </md-assist-chip>
    </div>

    <!-- Usage Stats -->
    <div class="barcode-stats-row">
      <div class="stat-item">
        <md-icon>trending_up</md-icon>
        <span class="stat-value">{{ barcode.usage_count || 0 }}</span>
        <span class="stat-label">scans</span>
      </div>
      <div v-if="barcode.last_used" class="stat-item">
        <md-icon>schedule</md-icon>
        <span class="stat-value">{{ formatRelativeTime(barcode.last_used) }}</span>
      </div>
      <div v-if="barcode.usage_stats" class="stat-item">
        <md-icon>today</md-icon>
        <span class="stat-value">{{ barcode.usage_stats.daily_used }}</span>
        <span class="stat-label">today</span>
      </div>
    </div>

    <!-- Daily Limit Section -->
    <BarcodeDailyLimitControl
      v-if="barcode.is_owned_by_current_user"
      :barcode="barcode"
      :updating="updating"
      @update-limit="(b, value) => $emit('update-limit', b, value)"
      @increment-limit="(b) => $emit('increment-limit', b)"
      @decrement-limit="(b) => $emit('decrement-limit', b)"
      @toggle-unlimited-switch="(b, e) => $emit('toggle-unlimited-switch', b, e)"
      @apply-limit-preset="(b, value) => $emit('apply-limit-preset', b, value)"
    />

    <!-- Card Actions -->
    <div class="barcode-card-actions">
      <md-filled-tonal-button
        v-if="!isActive"
        :disabled="pullEnabled"
        :title="pullEnabled ? 'Disabled when auto-pull is enabled' : 'Set as active barcode'"
        @click="$emit('set-active', barcode)"
      >
        <md-icon slot="icon">check_circle</md-icon>
        Set Active
      </md-filled-tonal-button>
      <md-outlined-button
        v-if="barcode.is_owned_by_current_user"
        @click="$emit('toggle-share', barcode)"
      >
        <md-icon slot="icon">{{ barcode.share_with_others ? 'lock_open' : 'lock' }}</md-icon>
        {{ barcode.share_with_others ? 'Public' : 'Private' }}
      </md-outlined-button>
      <md-icon-button v-if="barcode.is_owned_by_current_user" @click="$emit('delete', barcode)">
        <md-icon>delete</md-icon>
      </md-icon-button>
    </div>
  </article>
</template>

<script setup lang="ts">
import type { PropType } from 'vue';
import type { Barcode } from '@barcode';
import { useBarcodesListLogic } from '@dashboard/composables/facades/useBarcodesListLogic';
import BarcodeDailyLimitControl from './BarcodeDailyLimitControl.vue';

// Presentational single-barcode card. State lives in the parent; display helpers
// are pure functions safe to call per-item.
defineProps({
  barcode: { type: Object as PropType<Barcode>, required: true },
  isActive: { type: Boolean, default: false },
  pullEnabled: { type: Boolean, default: false },
  updating: { type: Boolean, default: false },
});

defineEmits<{
  'set-active': [barcode: Barcode];
  'toggle-share': [barcode: Barcode];
  delete: [barcode: Barcode];
  'update-limit': [barcode: Barcode, value: string];
  'increment-limit': [barcode: Barcode];
  'decrement-limit': [barcode: Barcode];
  'toggle-unlimited-switch': [barcode: Barcode, event: Event];
  'apply-limit-preset': [barcode: Barcode, value: number];
}>();

const {
  iconForType,
  getBarcodeDisplayTitle,
  getBarcodeTypeLabel,
  getProfileLabel,
  getProfileTooltip,
  getBarcodeDisplayId,
  formatRelativeTime,
} = useBarcodesListLogic();
</script>

<style src="../styles/BarcodeListItem.css"></style>
