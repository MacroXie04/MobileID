import { defineConfig } from '@playwright/test';
import base from './playwright.config';
import { projectRoot } from '../build/alias.config.mjs';

const PORT = Number(process.env.E2E_PREVIEW_PORT ?? 4175);
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  ...base,
  testMatch: ['login.spec.ts', 'auth-redirects.spec.ts', 'dashboard.spec.ts'],
  use: { ...base.use, baseURL: BASE_URL },
  webServer: {
    cwd: projectRoot,
    command: `VITE_API_BASE_URL=/ npm run build && npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 180 * 1000,
  },
});
