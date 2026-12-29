const { chromium } = require('playwright-core');
const { execFileSync } = require('child_process');
const path = require('path');

const OUT = process.argv[2] || '.';
const LANDING = 'http://localhost:3200';
const DASHBOARD = 'http://localhost:3000';
let failed = 0;
const check = (name, ok, detail = '') => {
  failed += !ok;
  console.log(ok ? '✅' : '❌', name, ok ? '' : detail);
};
const node = (script, ...args) => execFileSync('node', [path.join(__dirname, script), ...args], { encoding: 'utf8' }).trim();
const cookieOf = async (context, name) => (await context.cookies()).find((cookie) => cookie.name === name);

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
    args: ['--host-resolver-rules=MAP localhost 172.30.32.1', '--no-sandbox'],
  });
  const context = await browser.newContext({ locale: 'ar-EG', viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(`${LANDING}/ar?utm_source=FB&utm_medium=paid&utm_campaign=UI_Test&fbclid=IwAR_ui_1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const attr = await cookieOf(context, 'academyos_attr');
  const value = attr ? JSON.parse(decodeURIComponent(decodeURIComponent(attr.value))) : null;
  check('الهبوط: كوكي الإسناد اتكتب', Boolean(value), attr);
  check('الهبوط: أول وآخر حملة والإعلان والصفحة', value && value.l?.campaign === 'UI_Test' && value.f?.campaign === 'UI_Test' && value.ad?.fbclid === 'IwAR_ui_1' && value.lp === '/ar', value);
  const hero = await page.locator('a[href*="cta=home.hero"]').count();
  check('الهبوط: زرار البطل عليه مكانه (cta=home.hero)', hero > 0, hero);

  await page.goto(`${LANDING}/ar/pricing`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const again = JSON.parse(decodeURIComponent(decodeURIComponent((await cookieOf(context, 'academyos_attr')).value)));
  check('الهبوط: زيارة من غير وسم مابتمسحش الحملة', again.l?.campaign === 'UI_Test', again);

  await page.goto(`${DASHBOARD}/register?cta=pricing.plan-kayan`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  const withCta = JSON.parse(decodeURIComponent(decodeURIComponent((await cookieOf(context, 'academyos_attr')).value)));
  check('الداشبورد: الزرار اتضاف للكوكي والحملة فاضلة', withCta.p === 'pricing.plan-kayan' && withCta.l?.campaign === 'UI_Test', withCta);

  const email = `e2e-mkt-ui-${Date.now()}@example.com`;
  for (let attempt = 0; attempt < 20 && !(await page.locator('input[type="email"]').count()); attempt++) {
    await page.locator('[role="tab"]', { hasText: /البريد|Email/ }).click({ timeout: 120000 });
    await page.waitForTimeout(1500);
  }
  await page.locator('input[type="email"]').fill(email);
  await page.locator('form button[type="submit"]').click();
  await page.locator('#otp').waitFor({ timeout: 60000 });
  await page.locator('#otp').fill(node('otp-code.cjs', email));
  await page.locator('form button[type="submit"]').click();
  await page.locator('#heardFrom').waitFor({ timeout: 60000 });

  await page.locator('#fullname').fill('Marketing UI Tester');
  await page.locator('#dateOfBirth').fill('1995-01-01');
  await page.locator('#heardFrom').selectOption('whatsapp_telegram_group');
  await page.locator('#segment').selectOption('academy');
  await page.locator('#students').selectOption('50_200');
  await page.locator('#password').fill('e2e-Pass-2026');
  await page.locator('#confirmPassword').fill('e2e-Pass-2026');
  await page.screenshot({ path: path.join(OUT, 'register-profile.png'), fullPage: true });
  if (process.env.DEBUG) {
    page.on('request', (request) => {
      if (request.url().includes('/api/auth/callback/credentials')) console.log('POST', decodeURIComponent(request.postData() ?? '').slice(0, 800));
    });
  }
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/register'), { timeout: 120000 });

  let row = null;
  for (let attempt = 0; attempt < 10 && !row; attempt++) {
    const out = node('marketing-db.cjs', 'email', email);
    row = out ? JSON.parse(out) : null;
    if (!row) await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  check('التسجيل: سطر الإسناد اتكتب', Boolean(row));
  if (row) {
    check('التسجيل: الحملة من كوكي الهبوط', row.last?.source === 'facebook' && row.last?.campaign === 'ui_test', row.last);
    check('التسجيل: الصفحة والزرار', row.page?.slug === 'pricing' && row.page?.cta === 'plan-kayan', row.page);
    check('التسجيل: «عرفتنا منين» ونوع العميل', row.heardFrom === 'whatsapp_telegram_group' && row.segment === 'academy' && row.students === '50_200', row);
    check('التسجيل: رقم الإعلان', row.adIds?.fbclid === 'IwAR_ui_1', row.adIds);
    check('التسجيل: ويب', row.client === 'web', row.client);
  }
  check('مفيش أخطاء جافاسكريبت في الصفحات', errors.length === 0, errors);

  await browser.close();
  console.log(failed ? `\nفشل ${failed}` : '\nكله سليم');
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
