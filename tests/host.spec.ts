import { test } from '@playwright/test';

// Credentials come from env vars (GitHub Secrets on CI). The test fails if either is missing.
const requireEnv = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
};

test('login 123host - screenshots before/after', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  const EMAIL = requireEnv('HOST_EMAIL');
  const PASSWORD = requireEnv('HOST_PASSWORD');

  const snap = async (name: string) => {
    await testInfo.attach(name, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  };

  await page.goto('https://client.123host.vn/index.php?/clientarea/');
  await snap('1-before-input');

  await page.getByRole('textbox', { name: 'Email' }).fill(EMAIL);
  await page.getByRole('textbox', { name: 'Mật khẩu' }).fill(PASSWORD);
  await snap('2-after-input');

  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  // The site may never reach networkidle (chat widget, trackers) - wait at most 10s.
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  await snap('3-after-submit');
});
