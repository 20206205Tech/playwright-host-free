import { test } from '@playwright/test';

// Set real credentials via env vars (e.g. GitHub Secrets). Placeholders are used otherwise,
// so the login is expected to fail for now - the test only captures screenshots.
const EMAIL = process.env.HOST_EMAIL ?? 'vuvannghia.work@gmail.com';
const PASSWORD = process.env.HOST_PASSWORD ?? 'p234567';

test('login 123host - screenshots before/after', async ({ page }, testInfo) => {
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
  await page.waitForLoadState('networkidle').catch(() => {});
  await snap('3-after-submit');
});
