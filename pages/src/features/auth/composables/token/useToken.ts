import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { clearAuthCookies, clearAuthStorage } from '@shared/utils/services/cookie';
import { logger } from '@shared/utils/services/logger';
import {
  checkAuthenticationError as sharedCheckAuthenticationError,
  refreshToken as sharedRefreshToken,
} from '@auth/api/handlers/tokenRefresh';

declare global {
  interface Window {
    isLoggingOut?: boolean;
  }
}

const isRefreshingToken = ref(false);

export function useToken() {
  const router = useRouter();

  /**
   * Check if response indicates authentication error
   */
  function checkAuthenticationError(data: unknown, response?: Response | { status?: number }) {
    return sharedCheckAuthenticationError(data, response);
  }

  /**
   * Refresh the access token
   */
  async function refreshToken() {
    isRefreshingToken.value = true;
    try {
      return await sharedRefreshToken();
    } finally {
      isRefreshingToken.value = false;
    }
  }

  /**
   * Handle token expiration by first trying to refresh token, then redirecting if refresh fails
   */
  async function handleTokenExpired() {
    // Prevent duplicate calls and calls during refresh
    if (window.isLoggingOut || isRefreshingToken.value) return false;
    window.isLoggingOut = true;

    try {
      // First attempt to refresh the token
      const refreshSuccess = await refreshToken();

      if (refreshSuccess) {
        window.isLoggingOut = false;
        return true;
      }
    } catch (_error) {
      // Continue to logout process below
    }

    try {
      // Clear authentication information
      clearAuthCookies();
      clearAuthStorage();

      // Clear user profile cache to force reload on next login
      try {
        const { clearUserProfile } = await import('@profile');
        clearUserProfile();
      } catch (error) {
        logger.warn('Could not clear user profile cache:', error);
      }

      // Show prompt and redirect
      setTimeout(() => {
        try {
          router.push('/login');
        } catch (_error) {
          window.location.href = '/login';
        }
      }, 100);

      return false;
    } finally {
      // Always reset the flag to prevent deadlock
      setTimeout(() => {
        window.isLoggingOut = false;
      }, 1000);
    }
  }

  return {
    isRefreshingToken,
    checkAuthenticationError,
    refreshToken,
    handleTokenExpired,
  };
}
