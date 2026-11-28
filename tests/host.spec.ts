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

  // Suspended or any other status: fail (screenshot above is kept) so CI goes red.
  if (status.includes('tạm khoá')) {
    throw new Error(`${SERVICE_NAME} đang "Tạm khoá" - chờ kỹ thuật mở lại`);
  }
  expect(status, `Trạng thái không mong đợi: ${status}`).toBe('hoạt động');

  // Active: continue into the service
  await row.getByRole('link', { name: SERVICE_NAME }).click();
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  await snap(page, testInfo, '2-service-detail');

  // Service info block: each line = <small>label</small> + value (Tên miền, Ngày đăng ký, ...)
  const lines = page.locator('section.service-details .service-details-line');
  await expect(lines.first()).toBeVisible();
  const info: Record<string, string> = {};
  for (const line of await lines.all()) {
    const label = (await line.locator('small').innerText()).trim();
    const full = (await line.innerText()).trim();
    info[label] = full.slice(full.indexOf(label) + label.length).trim();
  }

  // Show it: report header (annotations), terminal / CI log, and a JSON attachment
  for (const [label, value] of Object.entries(info)) {
    testInfo.annotations.push({ type: label, description: value });
  }
  console.log(`\n${SERVICE_NAME}:\n` + Object.entries(info).map(([k, v]) => `  ${k}: ${v}`).join('\n'));
  await testInfo.attach('service-info.json', {
    body: JSON.stringify({ service: SERVICE_NAME, status, ...info }, null, 2),
    contentType: 'application/json',
  });

  for (const key of ['Tên miền', 'Ngày đăng ký', 'Chu kỳ thanh toán']) {
    expect(info[key], `Thiếu thông tin "${key}"`).toBeTruthy();
  }

  // --- paste codegen steps here ---
});
