import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { CLIENT_AREA } from './constants';

const SERVICE_NAME = 'Free-Host-200-DA';

const snap = async (page: Page, testInfo: TestInfo, name: string) => {
  await testInfo.attach(name, {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
};

// "HOẠT ĐỘNG" / "Tạm khoá" / "Tạm khóa" -> lowercase NFC, both spellings of "khoá" unified
const normalize = (s: string) =>
  s.normalize('NFC').toLowerCase().replace('khóa', 'khoá').replace(/\s+/g, ' ').trim();

// Runs already logged in (session from auth.setup.ts).
// Record new steps with `npm run codegen` and paste them below.
test('client area - after login', async ({ page }, testInfo) => {
  await page.goto(CLIENT_AREA);
  await expect(page.getByRole('textbox', { name: 'Mật khẩu' })).toBeHidden();

  // Status cell of the service row on the dashboard (2nd column: "Trạng thái")
  const row = page
    .locator('#dashboard_services_list')
    .getByRole('row')
    .filter({ hasText: SERVICE_NAME });
  const statusCell = row.getByRole('cell').nth(1);
  await expect(statusCell).toBeVisible();

  const status = normalize(await statusCell.innerText());
  testInfo.annotations.push({ type: 'service status', description: status });
  await snap(page, testInfo, `1-dashboard-status-${status.replace(/ /g, '-')}`);

  // Suspended: keep the screenshot and stop here - try again later.
  test.skip(status.includes('tạm khoá'), `${SERVICE_NAME} đang "Tạm khoá" - chờ kỹ thuật mở lại`);

  // Anything other than "Hoạt động" is unexpected: fail so it shows up in the report.
  expect(status, `Trạng thái không mong đợi: ${status}`).toBe('hoạt động');

  // Active: continue into the service
  await row.getByRole('link', { name: SERVICE_NAME }).click();
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  await snap(page, testInfo, '2-service-detail');

  // --- paste codegen steps here ---
});
