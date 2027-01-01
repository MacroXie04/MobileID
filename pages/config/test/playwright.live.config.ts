import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';
import { projectRoot } from '../build/alias.config.mjs';

const HOST = '127.0.0.1';
const DEV_PORT = Number(process.env.E2E_DEV_PORT || 4176);
const API_PORT = Number(process.env.E2E_API_PORT || 8010);
const BASE_URL = `http://${HOST}:${DEV_PORT}`;
const API_URL = `http://${HOST}:${API_PORT}`;

export default defineConfig({
  ...base,
  testDir: '../../tests/e2e-live',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    ...base.use,
    baseURL: BASE_URL,
  },
  projects: [
    {
      name: 'chromium-live',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      cwd: projectRoot,
      command: `E2E_FRONTEND_ORIGIN=${BASE_URL} python3 tests/e2e-live/backend_server.py`,
      url: `${API_URL}/health/`,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 120 * 1000,
    },
    {
      cwd: projectRoot,
      command: `VITE_API_BASE_URL=${API_URL} npm run dev -- --host ${HOST} --port ${DEV_PORT} --strictPort`,
      url: BASE_URL,
      reuseExistingServer: false,
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 120 * 1000,
    },
  ],
});
