import { test, expect } from '@playwright/test';

test('test', async ({ page }) => {
  await page.goto('https://client.123host.vn/index.php?/clientarea/');
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill('e123456');
  await page.getByText('Mật khẩu').first().click();
  await page.getByRole('textbox', { name: 'Mật khẩu' }).click();
  await page.getByRole('textbox', { name: 'Mật khẩu' }).fill('p234567');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.getByRole('textbox', { name: 'Email' }).press('ControlOrMeta+a');
  await page.getByRole('textbox', { name: 'Email' }).fill('vuvannghia.work@gmail.com');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
});