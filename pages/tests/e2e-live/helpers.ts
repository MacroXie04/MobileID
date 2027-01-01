import { expect, request } from '@playwright/test';
import type { APIRequestContext, Page } from '@playwright/test';

export const API_URL = `http://127.0.0.1:${process.env.E2E_API_PORT || 8010}`;
export const PASSWORD = 'MobileID-e2e-pass!';
export const USERS = {
  login: 'e2e_login',
  refresh: 'e2e_refresh',
  csrf: 'e2e_csrf',
  devices: 'e2e_devices',
} as const;

export async function loginThroughUi(page: Page, username: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(PASSWORD);
  const loginResponse = page.waitForResponse(
    (response) =>
      response.url() === `${API_URL}/authn/login/` && response.request().method() === 'POST'
  );
  const userResponse = page.waitForResponse(
    (response) =>
      response.url() === `${API_URL}/authn/user_info/` && response.request().method() === 'GET'
  );
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  expect((await loginResponse).status()).toBe(200);
  const userInfo = await userResponse;
  expect(userInfo.status()).toBe(200);
  expect((await userInfo.json()).username).toBe(username);
  await page.waitForURL((url) => url.pathname === '/');
}

export async function loginThroughApi(username: string): Promise<APIRequestContext> {
  const context = await request.newContext({ baseURL: API_URL });
  const response = await context.post('/authn/login/', {
    data: { username, password: PASSWORD },
  });
  expect(response.status()).toBe(200);
  return context;
}

export async function cookieValue(page: Page, name: string): Promise<string> {
  const cookie = (await page.context().cookies()).find((item) => item.name === name);
  expect(cookie, `${name} cookie`).toBeDefined();
  return cookie!.value;
}

export async function openDevices(page: Page): Promise<void> {
  await page.goto('/dashboard?tab=Devices');
  await expect(page.getByRole('heading', { name: 'Logged-in Devices' })).toBeVisible();
  await expect(page.getByText('Loading devices...')).toHaveCount(0);
}

export async function waitForSeparateSession(page: Page): Promise<void> {
  await page.waitForTimeout(3000);
}

export function decodeExpiration(token: string): number {
  const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
  return payload.exp as number;
}
