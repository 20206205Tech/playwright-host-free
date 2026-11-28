// Runs Playwright codegen (already logged in) and writes the recording to
// temp/temp_YYYY_MM_DD_HH_MM_SS_micro.spec.ts
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
// Relative (cwd = root) so the generated test.use({ storageState }) also works on CI.
const AUTH_FILE = 'playwright/.auth/user.json';
const URL = 'https://client.123host.vn/index.php?/clientarea/';

if (!fs.existsSync(path.join(root, AUTH_FILE))) {
  console.error(`Missing ${AUTH_FILE} - run "npm run login" first.`);
  process.exit(1);
}

const now = new Date();
const pad = (n, len = 2) => String(n).padStart(len, '0');
const micro = now.getMilliseconds() * 1000 + Number((process.hrtime.bigint() / 1000n) % 1000n);
const stamp = [
  now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate()),
  pad(now.getHours()), pad(now.getMinutes()), pad(now.getSeconds()), pad(micro, 6),
].join('_');

const outDir = path.join(root, 'temp'); // outside testDir: not run by `playwright test`
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, `temp_${stamp}.spec.ts`);
console.log(`Recording to ${path.relative(root, outFile)}`);

const cli = require.resolve('@playwright/test/cli', { paths: [root] });
const result = spawnSync(process.execPath, [
  cli, 'codegen',
  '--device=Desktop Chrome',
  `--load-storage=${AUTH_FILE}`,
  '-o', outFile,
  URL,
], { stdio: 'inherit', cwd: root });

process.exit(result.status ?? 1);
