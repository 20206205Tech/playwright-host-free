import { test as setup, expect } from '@playwright/test';
import { AUTH_FILE, CLIENT_AREA } from './constants';

// Credentials come from env vars (.env locally, GitHub Secrets on CI). Fails if either is missing.
const requireEnv = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
};

// Logs in once and saves the session; tests and codegen reuse it via AUTH_FILE.
setup('login 123host', async ({ page }, testInfo) => {
  setup.setTimeout(60_000);
  const EMAIL = requireEnv('HOST_EMAIL');
  const PASSWORD = requireEnv('HOST_PASSWORD');

  const snap = async (name: string) => {
    await testInfo.attach(name, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  };

  await page.goto(CLIENT_AREA);
  await snap('1-before-input');

  await page.getByRole('textbox', { name: 'Email' }).fill(EMAIL);
  await page.getByRole('textbox', { name: 'Mật khẩu' }).fill(PASSWORD);
  await snap('2-after-input');

  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  // The site may never reach networkidle (chat widget, trackers) - wait at most 10s.
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  await snap('3-after-submit');

  // Login succeeded only if the password field is gone.
  await expect(page.getByRole('textbox', { name: 'Mật khẩu' })).toBeHidden();

  await page.context().storageState({ path: AUTH_FILE });
});
