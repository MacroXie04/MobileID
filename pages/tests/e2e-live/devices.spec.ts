import { expect, test } from '@playwright/test';
import {
  API_URL,
  USERS,
  loginThroughApi,
  loginThroughUi,
  openDevices,
  waitForSeparateSession,
} from './helpers';

test('revoking another device disables its access and refresh tokens', async ({ page }) => {
  const otherDevice = await loginThroughApi(USERS.devices);
  try {
    await waitForSeparateSession(page);
    await loginThroughUi(page, USERS.devices);
    await openDevices(page);
    expect((await otherDevice.get('/authn/user_info/')).status()).toBe(200);

    const currentCard = page.locator('.device-card.current-device');
    const otherCard = page.locator('.device-card:not(.current-device)');
    await expect(currentCard).toHaveCount(1);
    await expect(otherCard).toHaveCount(1);
    const revokeResponse = page.waitForResponse(
      (response) =>
        /\/authn\/devices\/\d+\/revoke\/$/.test(response.url()) &&
        response.request().method() === 'DELETE'
    );
    await otherCard.locator('.revoke-button').click();
    const revoked = await revokeResponse;
    expect(revoked.status()).toBe(200);
    expect((await revoked.json()).message).toBe('Device logged out successfully');

    await expect(otherCard).toHaveCount(0);
    await expect(currentCard).toHaveCount(1);
    expect((await otherDevice.get('/authn/user_info/')).status()).toBe(401);
    expect((await otherDevice.post('/authn/token/refresh/', { data: {} })).status()).toBe(401);
    expect((await page.request.get(`${API_URL}/authn/user_info/`)).status()).toBe(200);
  } finally {
    await otherDevice.dispose();
  }
});
