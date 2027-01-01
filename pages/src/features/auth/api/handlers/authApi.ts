import { ApiError, apiRequest } from '@shared/api/services/client';
import api from '@shared/api/services/axios';
import { clearAuthCookies, clearAuthStorage } from '@shared/utils/services/cookie';
import { clearUserInfo } from '@auth/state/authState';
import { logger } from '@shared/utils/services/logger';
import { refreshToken } from './tokenRefresh';
import type { InternalAxiosRequestConfig } from 'axios';
import type { AuthUser, LoginResponse, RegisterPayload, RegisterResponse } from '@auth/types/auth';

type RetryableRequestConfig = InternalAxiosRequestConfig & { _authRetry?: boolean };

let isRedirectingToLogin = false;

function handleRefreshFailure() {
  clearAuthCookies();
  clearAuthStorage();
  if (!isRedirectingToLogin && !window.location.pathname.includes('/login')) {
    isRedirectingToLogin = true;
    window.location.href = '/login';
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config as RetryableRequestConfig | undefined;
    if (error.response?.status !== 401 || !request || isRedirectingToLogin) {
      return Promise.reject(error);
    }

    if (!request._authRetry) {
      request._authRetry = true;
      if (await refreshToken()) {
        return api(request);
      }
    }

    handleRefreshFailure();
    return Promise.reject(error);
  }
);

export async function login(username: string, password: string): Promise<LoginResponse> {
  try {
    const response = await apiRequest<LoginResponse>('/authn/login/', {
      method: 'POST',
      body: { username, password },
    });

    // Server sets auth cookies; no localStorage storage needed
    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      const detail = error.data?.detail || 'Invalid username or password.';
      const existingData = error.data && typeof error.data === 'object' ? error.data : {};
      throw new ApiError(detail, error.status, { ...existingData, detail });
    }
    throw error;
  }
}

export async function userInfo(): Promise<AuthUser | null> {
  try {
    return await apiRequest<AuthUser>('/authn/user_info/');
  } catch (error) {
    if (error instanceof ApiError) {
      // Return null for auth errors (401/403) to indicate "not authenticated".
      // Re-throw server errors (5xx) so callers can distinguish them.
      if (error.status >= 500) {
        throw error;
      }
      return null;
    }
    // Re-throw other errors (e.g., network errors)
    throw error;
  }
}

export async function establishAuthenticatedSession(): Promise<AuthUser | null> {
  return userInfo();
}

export async function logout() {
  try {
    // The original implementation ignored errors. We'll log a warning.
    await apiRequest('/authn/logout/', { method: 'POST' });
  } catch (error) {
    logger.warn('Logout request failed:', error);
  } finally {
    // Always clear cookies, storage, and cached user info on logout
    clearAuthCookies();
    clearAuthStorage();
    clearUserInfo();
  }
}

// register
export async function register(userData: RegisterPayload): Promise<RegisterResponse> {
  try {
    const response = await apiRequest<RegisterResponse>('/authn/register/', {
      method: 'POST',
      body: userData,
    });

    // Server sets auth cookies; no localStorage storage needed
    return response;
  } catch (error) {
    // If token-related error, try to log out to clear cookies and then retry registration.
    if (error instanceof ApiError) {
      const errorMessage = JSON.stringify(error.data || {}).toLowerCase();
      if (errorMessage.includes('token_not_valid') || errorMessage.includes('token is expired')) {
        await logout();
        // Retry registration. A second failure will now correctly bubble up.
        return apiRequest<RegisterResponse>('/authn/register/', { method: 'POST', body: userData });
      }
    }
    throw error;
  }
}
