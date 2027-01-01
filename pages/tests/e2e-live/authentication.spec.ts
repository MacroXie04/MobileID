import { expect, test } from '@playwright/test';
import { API_URL, USERS, cookieValue, decodeExpiration, loginThroughUi } from './helpers';

test('login establishes a real cookie session and enters the application', async ({ page }) => {
  await loginThroughUi(page, USERS.login);

  const accessToken = await cookieValue(page, 'access_token');
  const refreshToken = await cookieValue(page, 'refresh_token');
  expect(accessToken.split('.')).toHaveLength(3);
  expect(refreshToken.split('.')).toHaveLength(3);
  expect(decodeExpiration(accessToken)).toBeGreaterThan(Date.now() / 1000);
  const userInfo = await page.request.get(`${API_URL}/authn/user_info/`);
  expect(userInfo.status()).toBe(200);
  expect((await userInfo.json()).is_activated).toBe(true);
});

test('an expired access token is refreshed and rotated by Django', async ({ page }) => {
  await loginThroughUi(page, USERS.refresh);
  const expiredToken = await cookieValue(page, 'access_token');
  const previousRefreshToken = await cookieValue(page, 'refresh_token');
  const remainingMs = decodeExpiration(expiredToken) * 1000 - Date.now() + 250;
  if (remainingMs > 0) await page.waitForTimeout(remainingMs);

  await expect
    .poll(async () => (await page.request.get(`${API_URL}/authn/user_info/`)).status())
    .toBe(401);

  const refreshResponse = page.waitForResponse(
    (response) =>
      response.url() === `${API_URL}/authn/token/refresh/` && response.request().method() === 'POST'
  );
  await page.goto('/dashboard');
  const refreshed = await refreshResponse;
  expect(refreshed.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'MobileID Dashboard', level: 3 })).toBeVisible();
  expect(await cookieValue(page, 'access_token')).not.toBe(expiredToken);
  expect(await cookieValue(page, 'refresh_token')).not.toBe(previousRefreshToken);
  expect((await page.request.get(`${API_URL}/authn/user_info/`)).status()).toBe(200);
});
