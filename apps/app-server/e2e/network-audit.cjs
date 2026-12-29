const { chromium } = require(process.env.HOME + '/.cache/academyos-e2e/pw/node_modules/playwright-core');
const API = process.env.API ?? 'http://172.30.32.1:4000/graphql';
const DASHBOARD = process.env.DASHBOARD ?? 'http://localhost:3000';
const HOST_RULES = process.env.HOST_RULES ?? 'MAP localhost 172.30.32.1';
const PAGES = process.argv.slice(2).length ? process.argv.slice(2) : ['/apps', '', '/courses'];

const gql = async (query, variables, token, platform) => {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-client': 'platform-web', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(platform ? { 'x-platform': platform } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data;
};

(async () => {
  const token = (await gql('mutation($i: ApiLoginInput!){ login(input:$i){ tokens { accessToken } } }', { i: { type: 'EMAIL', identifier: 'e2e-staff@example.com', password: 'e2e-Pass-2026', context: { deviceId: 'e2e' } } })).login.tokens.accessToken;
  const sub = `e2e-net-${Date.now() % 1e6}`;
  await gql('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', { i: { name: 'E2E Net', subdomain: sub } }, token);
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
    args: [`--host-resolver-rules=${HOST_RULES}`],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    let log = null;
    page.on('request', (request) => {
      const url = request.url();
      if (!log || !(url.includes('/graphql') || url.includes('/api/') || url.includes(':4000'))) return;
      const op = (request.postData()?.match(/(query|mutation)\s+(\w+)/) || [])[2] || '';
      log.push(`${request.method()} ${url.replace(DASHBOARD, '').replace(/\?.*/, '')} ${op}`.trim());
    });

    await page.goto(`${DASHBOARD}/login`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.getByText('البريد الإلكتروني', { exact: true }).click({ timeout: 180000 });
    await page.locator('input[type=text], input[type=email]').first().fill('e2e-staff@example.com');
    await page.locator('input[name=password]').fill('e2e-Pass-2026');
    await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 90000 });
    await page.waitForTimeout(6000);

    for (const path of PAGES) {
      log = [];
      await page.goto(`${DASHBOARD}/platform/${sub}${path}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
      await page.waitForTimeout(12000);
      const counts = {};
      for (const line of log) counts[line] = (counts[line] || 0) + 1;
      console.log(`\n=== ${path || '/'} : ${log.length} طلب`);
      for (const [line, count] of Object.entries(counts)) console.log(`  ${count}× ${line}`);
    }
  } finally {
    await browser.close();
    await gql('mutation{ deletePlatform { success } }', null, token, sub).catch(() => undefined);
  }
})();
