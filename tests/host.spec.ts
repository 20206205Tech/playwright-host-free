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

  // --- Tab "Thông tin dịch vụ": each line = <small>label</small> + value ---
  const lines = page.locator('section.service-details .service-details-line');
  await expect(lines.first()).toBeVisible();
  const details: Record<string, string> = {};
  for (const line of await lines.all()) {
    const label = (await line.locator('small').innerText()).trim();
    const full = (await line.innerText()).trim();
    details[label] = full.slice(full.indexOf(label) + label.length).trim();
  }

  // --- Tab "Thời hạn & Gia hạn" ---
  await page.getByRole('link', { name: 'Thời hạn & Gia hạn' }).click();
  const renewTable = page.getByRole('table').filter({ hasText: 'Ngày đến hạn' });

  // Table rows with 2 cells = label | value
  const readRenewal = async () => {
    await expect(renewTable).toBeVisible();
    const data: Record<string, string> = {};
    for (const r of await renewTable.getByRole('row').all()) {
      const cells = await r.getByRole('cell').allInnerTexts();
      if (cells.length !== 2) continue; // skip the form / FAQ rows
      // Keep only the first line (drops the VIP promo text under the renewal message)
      data[cells[0].trim()] = cells[1].trim().split('\n')[0].trim();
    }
    return data;
  };

  await snap(page, testInfo, '3-renewal');
  let renewal = await readRenewal();

  // --- Auto renew: <form method="POST"><input name="make" value="renew"><input type="submit"></form>
  // The submit button is disabled ("Chưa đến thời điểm gia hạn") until renewal opens.
  const renewButton = renewTable
    .locator('form')
    .filter({ has: page.locator('input[name="make"][value="renew"]') })
    .locator('input[type="submit"], button[type="submit"], button:not([type])');
  await expect(renewButton).toHaveCount(1);

  let renewResult: string;
  if (await renewButton.isEnabled()) {
    const label = (await renewButton.getAttribute('value')) ?? (await renewButton.innerText());
    const dueBefore = renewal['Ngày đến hạn'];

    page.once('dialog', (d) => d.accept()); // accept a confirm() popup if the site shows one
    await Promise.all([page.waitForLoadState('load'), renewButton.click()]);
    await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
    await snap(page, testInfo, '4-after-renew');

    // Reload the tab to read the fresh due date
    await page.getByRole('link', { name: 'Thời hạn & Gia hạn' }).click();
    await snap(page, testInfo, '5-renewal-after');
    renewal = await readRenewal();
    const dueAfter = renewal['Ngày đến hạn'];

    renewResult = `Đã bấm "${label}": ${dueBefore} → ${dueAfter}`;
    console.log(`\n${renewResult}`);
    // Renewal must have moved the due date, otherwise fail so it shows up (CI red).
    expect(dueAfter, `Gia hạn không thành công, ngày đến hạn vẫn là ${dueBefore}`).not.toBe(dueBefore);
  } else {
    renewResult = 'Chưa đến thời điểm gia hạn - không bấm';
  }

  const info = { 'Thông tin dịch vụ': details, 'Thời hạn & Gia hạn': renewal };

  // Report header (annotations): only the renewal fields below.
  // Everything is still printed to the terminal / CI log and attached as JSON.
  const ANNOTATED = ['Ngày đến hạn', 'Cho phép thực hiện gia hạn'];
  for (const label of ANNOTATED) {
    if (renewal[label]) {
      testInfo.annotations.push({ type: `Thời hạn & Gia hạn › ${label}`, description: renewal[label] });
    }
  }
  testInfo.annotations.push({ type: 'Thời hạn & Gia hạn › Tự động gia hạn', description: renewResult });

  let log = `\n${SERVICE_NAME} (${status}):`;
  for (const [section, fields] of Object.entries(info)) {
    log += `\n  [${section}]`;
    for (const [label, value] of Object.entries(fields)) {
      log += `\n    ${label}: ${value}`;
    }
  }
  console.log(log);
  await testInfo.attach('service-info.json', {
    body: JSON.stringify({ service: SERVICE_NAME, status, ...info }, null, 2),
    contentType: 'application/json',
  });

  for (const key of ['Tên miền', 'Ngày đăng ký', 'Chu kỳ thanh toán']) {
    expect(details[key], `Thiếu thông tin "${key}"`).toBeTruthy();
  }
  for (const key of ['ID Dịch vụ', 'Chu kỳ gia hạn', 'Ngày đến hạn']) {
    expect(renewal[key], `Thiếu thông tin "${key}"`).toBeTruthy();
  }

  // --- paste codegen steps here ---
});
