import { baseURL } from '@shared/config/config';
import { logger } from '@shared/utils/services/logger';

export const HEALTH_CHECK_TIMEOUT_MS = 3000;
export const POLL_INTERVAL_MS = 2000;

export async function checkServerHealth(timeoutMs = HEALTH_CHECK_TIMEOUT_MS): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseURL}/health/`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeoutId);
    if (!response.ok) return false;
    const data = await response.json();
    return data.status === 'healthy';
  } catch (error) {
    clearTimeout(timeoutId);
    const err = error as Error;
    if (err.name === 'AbortError') {
      logger.debug('Health check timed out - server may be cold starting');
    } else {
      logger.error('Health check failed:', err.message);
    }
    return false;
  }
}
