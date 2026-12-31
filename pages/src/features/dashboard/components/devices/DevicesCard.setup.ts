import '@dashboard/styles/BarcodeDashboard.css';

import { useDevicesLogic } from '@dashboard/composables/facades/useDevicesLogic';

/**
 * Setup function for DevicesCard component.
 * Provides device management logic and state.
 */
export function useDevicesCardSetup() {
  const {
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
  } = useDevicesLogic();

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
