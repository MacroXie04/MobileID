import { expect, test } from '@playwright/test';
import {
  API_URL,
  USERS,
  loginThroughApi,
  loginThroughUi,
  openDevices,
  waitForSeparateSession,
} from './helpers';

test('cookie writes reject missing CSRF and the UI acquires a token for retry', async ({
  page,
}) => {
  const otherDevice = await loginThroughApi(USERS.csrf);
  try {
    await waitForSeparateSession(page);
    await loginThroughUi(page, USERS.csrf);
    await openDevices(page);
    await expect(page.locator('.device-card:not(.current-device)')).toHaveCount(1);
    expect((await otherDevice.get('/authn/user_info/')).status()).toBe(200);

    await page.evaluate(() => {
      document.cookie = 'csrftoken=; Max-Age=0; Path=/; SameSite=Lax';
    });
    const rejected = await page.evaluate(async (apiUrl) => {
      const response = await fetch(`${apiUrl}/authn/devices/revoke-all/`, {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      return { status: response.status, body: await response.json() };
    }, API_URL);
    expect(rejected.status).toBe(403);
    expect(rejected.body.detail).toContain('CSRF');
    expect((await otherDevice.get('/authn/user_info/')).status()).toBe(200);

    const revokeResponse = page.waitForResponse(
      (response) =>
        response.url() === `${API_URL}/authn/devices/revoke-all/` &&
        response.request().method() === 'DELETE'
    );
    await page.getByRole('button', { name: 'Log out all', exact: true }).click();
    const revoked = await revokeResponse;
    expect(revoked.status()).toBe(200);
    expect((await revoked.json()).revoked_count).toBe(1);
    await expect(page.locator('.device-card:not(.current-device)')).toHaveCount(0);
    expect((await otherDevice.get('/authn/user_info/')).status()).toBe(401);
  } finally {
    await otherDevice.dispose();
  }
});
