const { chromium } = require(process.env.HOME + '/.cache/academyos-e2e/pw/node_modules/playwright-core');
const API = process.env.API ?? 'http://172.30.32.1:4000/graphql';
const DASHBOARD = process.env.DASHBOARD ?? 'http://localhost:3000';
const HOST_RULES = process.env.HOST_RULES ?? 'MAP localhost 172.30.32.1';
const OUT = process.argv[2] ?? '.';
const gql = async (query, variables, token, platform) => {
  const res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', 'x-client': 'platform-web', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(platform ? { 'x-platform': platform } : {}) }, body: JSON.stringify({ query, variables }) });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data;
};
const LONG = 'اشرح لي بالتفصيل في اثنتي عشرة نقطة، كل نقطة في ثلاث جمل، كيف أجهّز منصّتي على أكاديمي أو إس من الصفر وأبدأ البيع: الكورسات والدروس والعروض والكوبونات والقالب والطلاب والامتحانات والتحليلات. لا تستخدم أي أداة، اكتب الشرح مباشرة.';
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

(async () => {
  const token = (await gql('mutation($i: ApiLoginInput!){ login(input:$i){ tokens { accessToken } } }', { i: { type: 'EMAIL', identifier: 'e2e-staff@example.com', password: 'e2e-Pass-2026', context: { deviceId: 'e2e' } } })).login.tokens.accessToken;
  const sub = `e2e-ui-${Date.now() % 1e6}`;
  await gql('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', { i: { name: 'E2E Atlas UI', subdomain: sub } }, token);
  log('platform', sub);
  const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell', args: [`--host-resolver-rules=${HOST_RULES}`] });
  const results = [];
  const check = (name, ok, extra = '') => { results.push(ok); log(ok ? '✅' : '❌', name, ok ? '' : extra); };
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    globalThis.page = p;
    await p.goto(`${DASHBOARD}/login`, { waitUntil: 'networkidle', timeout: 120000 });
    await p.screenshot({ path: `${OUT}/ui-0-login.png` });
    await p.getByText('البريد الإلكتروني', { exact: true }).click();
    await p.locator('input[type=text], input[type=email]').first().fill('e2e-staff@example.com');
    await p.locator('input[name=password]').fill('e2e-Pass-2026');
    await p.getByRole('button', { name: 'تسجيل الدخول' }).click();
    await p.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60000 });
    await p.evaluate(() => localStorage.setItem('academyos:assistant', JSON.stringify({ open: true })));
    await p.goto(`${DASHBOARD}/platform/${sub}`, { waitUntil: 'domcontentloaded', timeout: 120000 });

    const panel = p.locator('aside').filter({ has: p.locator('textarea') });
    const box = panel.locator('textarea');
    await box.waitFor({ timeout: 60000 });
    await box.fill(LONG);
    await box.press('Enter');
    const replyText = () => panel.evaluate((el) => {
      const items = [...el.querySelectorAll('ol > li')];
      return items.length ? items[items.length - 1].innerText : '';
    });
    await p.waitForFunction(() => {
      const el = [...document.querySelectorAll('aside')].find((a) => a.querySelector('textarea'));
      const items = el ? [...el.querySelectorAll('ol > li')] : [];
      return items.length >= 2 && items[items.length - 1].innerText.length > 40;
    }, null, { timeout: 90000 });
    const before = await replyText();
    check('الردّ بدأ يتكتب', before.length > 40);
    const writing = await panel.getByRole('button', { name: 'إيقاف الردّ' }).isVisible();
    check('زرار «إيقاف الردّ» ظاهر وهو بيكتب (الـrefresh هيبقى في النص)', writing);
    await p.screenshot({ path: `${OUT}/ui-1-before-refresh.png` });

    await p.reload({ waitUntil: 'domcontentloaded' });
    await box.waitFor({ timeout: 60000 });
    await panel.getByText(LONG).waitFor({ timeout: 30000 });
    check('بعد refresh: اللوحة على نفس المحادثة وسؤالي ظاهر', true);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/ui-2-after-refresh.png` });
    const mid = await replyText();
    check('والردّ رجع (اللي اتكتب قبل الـrefresh ظاهر)', mid.length >= Math.min(before.length, 40), `${mid.length} vs ${before.length}`);

    await panel.getByRole('button', { name: 'إيقاف الردّ' }).waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
    await p.waitForTimeout(800);
    const final = await replyText();
    await p.screenshot({ path: `${OUT}/ui-3-done.png` });
    check('الردّ كمّل لآخره بعد الرجوع', final.length > mid.length, `${final.length} vs ${mid.length}`);

    const conv = await p.evaluate((s) => JSON.parse(localStorage.getItem(`atlas:open:${s}`) || 'null'), sub);
    const data = await gql('query($c: ID!){ assistantConversationMessages(conversation:$c){ messages { role content status } activeRun { runId } } }', { c: conv?.conversationId }, token, sub);
    const saved = data.assistantConversationMessages.messages;
    check('السيرفر: سؤال وردّ كامل', saved.length === 2 && saved[1].status === 'complete', JSON.stringify(saved.map((m) => [m.role, m.status])));
    const probe = saved[1].content.replace(/\s+/g, ' ').slice(20, 60);
    const shown = final.replace(/\s+/g, ' ');
    check('الكلام ماتكرّرش (جزء من الردّ ظاهر مرّة واحدة)', shown.split(probe).length - 1 === 1, probe);

    await box.fill(LONG);
    await box.press('Enter');
    await p.waitForFunction(() => {
      const el = [...document.querySelectorAll('aside')].find((a) => a.querySelector('textarea'));
      const items = el ? [...el.querySelectorAll('ol > li')] : [];
      return items.length >= 4 && items[items.length - 1].innerText.length > 30;
    }, null, { timeout: 90000 });
    await panel.getByRole('button', { name: 'إيقاف الردّ' }).click();
    await panel.getByText('تم إيقاف الردّ بطلبك.').waitFor({ timeout: 30000 });
    check('«إيقاف» بيوقّف الردّ وبيقول كده', true);
    check('وزرار «إعادة السؤال» ظاهر', await panel.getByRole('button', { name: 'إعادة السؤال' }).isVisible());
    await p.screenshot({ path: `${OUT}/ui-4-stopped.png` });
    await p.reload({ waitUntil: 'domcontentloaded' });
    await panel.getByText('تم إيقاف الردّ بطلبك.').waitFor({ timeout: 30000 });
    check('وبعد refresh الحالة محفوظة', true);

    await p.evaluate((s) => { localStorage.setItem('academyos:assistant', JSON.stringify({ open: false })); localStorage.removeItem(`atlas:open:${s}`); }, sub);
    await p.goto(`${DASHBOARD}/platform/${sub}?atlas=${conv.conversationId}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await panel.getByText('تم إيقاف الردّ بطلبك.').waitFor({ timeout: 60000 });
    check('رابط الإشعار (?atlas=) بيفتح اللوحة على المحادثة', true);
    await p.waitForTimeout(1000);
    check('والمُعامل اتشال من العنوان', !new URL(p.url()).searchParams.has('atlas'), p.url());
  } catch (error) {
    check('السيناريو اتنفّذ', false, error.message);
    await globalThis.page?.screenshot({ path: `${OUT}/ui-fail.png` }).catch(() => {});
  } finally {
    await b.close();
    await gql('mutation{ deletePlatform { success } }', null, token, sub).catch((e) => log('cleanup failed', e.message));
    log(results.every(Boolean) ? 'كله سليم' : `فشل ${results.filter((x) => !x).length}`);
    process.exitCode = results.every(Boolean) ? 0 : 1;
  }
})();
