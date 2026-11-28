import { test, expect } from '@playwright/test';
import { CLIENT_AREA } from './constants';

// Runs already logged in (session from auth.setup.ts).
// Record new steps with `npm run codegen` and paste them below.
test('client area - after login', async ({ page }, testInfo) => {
  await page.goto(CLIENT_AREA);
  await expect(page.getByRole('textbox', { name: 'Mật khẩu' })).toBeHidden();

  // --- paste codegen steps here ---

  await testInfo.attach('client-area', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
});
