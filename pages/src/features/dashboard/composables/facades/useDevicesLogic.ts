import { computed, onMounted, ref } from 'vue';
import { useAuthenticatedRequest } from '@auth';
import type { AuthenticatedRequestError } from '@auth';
import { logger } from '@shared/utils/services/logger';
import type { Device, DevicesListResponse } from '@dashboard/types/dashboard';
import {
  formatDateTime,
  formatExpirationTime,
  formatRelativeTime,
  getDeviceIcon,
} from '../devices/deviceFormatters';

/**
 * Composable for managing user devices/sessions.
 * Provides functionality to list and display logged-in devices.
 */
export function useDevicesLogic() {
  const { apiCallWithAutoRefresh } = useAuthenticatedRequest();

  // Reactive state
  const devices = ref<Device[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const revoking = ref<number | 'all' | null>(null); // token_id being revoked, or 'all'

  /**
   * Fetch all devices/sessions for the current user.
   */
  async function fetchDevices() {
    loading.value = true;
    error.value = null;

    try {
      // The backend identifies the current device using the access token's iat claim
      // which is automatically included in the authenticated request
      const response = await apiCallWithAutoRefresh<DevicesListResponse>('/authn/devices/', {
        method: 'GET',
      });

      // Handle null/undefined response gracefully
      if (response && Array.isArray(response.devices)) {
        devices.value = response.devices;
      } else if (response && typeof response === 'object') {
        devices.value = response.devices || [];
      } else {
        devices.value = [];
      }
    } catch (err) {
      logger.error('Failed to fetch devices:', err);
      error.value = (err as AuthenticatedRequestError).message || 'Failed to load devices';
      devices.value = [];
    } finally {
      loading.value = false;
    }
  }

  /**
   * Revoke a specific device/session.
   * @param {number} tokenId - The token ID to revoke
   */
  async function revokeDevice(tokenId: number) {
    revoking.value = tokenId;
    try {
      await apiCallWithAutoRefresh(`/authn/devices/${tokenId}/revoke/`, {
        method: 'DELETE',
      });
      await fetchDevices();
    } catch (err) {
      logger.error('Failed to revoke device:', err);
      error.value = (err as AuthenticatedRequestError).message || 'Failed to log out device';
    } finally {
      revoking.value = null;
    }
  }

  /**
   * Revoke all other devices/sessions except the current one.
   */
  async function revokeAllOtherDevices() {
    revoking.value = 'all';
    try {
      await apiCallWithAutoRefresh('/authn/devices/revoke-all/', {
        method: 'DELETE',
      });
      await fetchDevices();
    } catch (err) {
      logger.error('Failed to revoke all devices:', err);
      error.value = (err as AuthenticatedRequestError).message || 'Failed to log out other devices';
    } finally {
      revoking.value = null;
    }
  }

  // Computed properties
  const currentDevice = computed(() => {
    return devices.value.find((d) => d.is_current) || null;
  });

  const otherDevices = computed(() => {
    return devices.value.filter((d) => !d.is_current);
  });

  const hasOtherDevices = computed(() => {
    return otherDevices.value.length > 0;
  });

  const deviceCount = computed(() => {
    return devices.value.length;
  });

  // Lifecycle
  onMounted(() => {
    fetchDevices();
  });

  return {
    // State
    devices,
    loading,
    error,
    revoking,

    // Computed
    currentDevice,
    otherDevices,
    hasOtherDevices,
    deviceCount,

    // Methods
    fetchDevices,
    revokeDevice,
    revokeAllOtherDevices,
    getDeviceIcon,
    formatRelativeTime,
    formatExpirationTime,
    formatDateTime,
  };
}
