const fs = require('fs');
const { chromium } = require(process.env.HOME + '/.cache/academyos-e2e/pw/node_modules/playwright-core');
const API = process.env.API ?? 'http://172.30.32.1:4000/graphql';
const DASHBOARD = process.env.DASHBOARD ?? 'http://localhost:3000';
const HOST_RULES = process.env.HOST_RULES ?? 'MAP localhost 172.30.32.1';
const OUT = process.argv[2];
const ONLY = process.argv[3];
const EMAIL = 'e2e-staff@example.com';
const PASSWORD = 'e2e-Pass-2026';

const gql = async (query, variables, token, platform) => {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-client': 'platform-web', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(platform ? { 'x-platform': platform } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors).slice(0, 300));
  return body.data;
};

async function seed(token, sub) {
  const a = (query, variables) => gql(query, variables, token, sub);
  const teacher = (await a('mutation($i: ApiSaveInstructorInput!){ saveInstructor(input:$i){ instructor { _id } } }', { i: { name: 'أ. أحمد سمير', title: 'مدرّس الفيزياء', bio: null, photo: null, subjects: [], visible: true } })).saveInstructor.instructor._id;
  const course = (await a('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id } } }', { i: { title: 'أساسيات الفيزياء للصف الثالث الثانوي', instructor: teacher } })).createCourse.course._id;
  const bank = (await a('mutation($i: ApiSaveQuestionBankInput!){ saveQuestionBank(input:$i){ id } }', { i: { name: 'بنك الفصل الأول' } })).saveQuestionBank.id;
  for (const text of ['ما وحدة قياس القوة؟', 'أيّ الكميات التالية متّجهة؟'])
    await a('mutation($i: ApiSaveQuestionInput!){ saveQuestion(input:$i){ id } }', {
      i: { bank, type: 'MCQ', difficulty: 'EASY', score: 2, text, options: ['النيوتن', 'الجول', 'الواط'], correctIndex: 0 },
    });
  const exam = (await a('mutation($i: ApiSaveExamInput!){ saveExam(input:$i){ id } }', { i: { title: 'امتحان الشهر الأول' } })).saveExam.id;
  const post = (await a('mutation($i: CreateBlogPostInput!){ createBlogPost(input:$i){ post { id } } }', { i: { title: 'كيف تذاكر الفيزياء بذكاء', body: [] } })).createBlogPost.post.id;
  await a('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', { i: { name: 'مجموعة السبت' } });
  const group = (await a('query{ studentGroups { groups { _id } } }')).studentGroups.groups[0]._id;
  return { course, bank, exam, post, group };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const token = (await gql('mutation($i: ApiLoginInput!){ login(input:$i){ tokens { accessToken } } }', { i: { type: 'EMAIL', identifier: EMAIL, password: PASSWORD, context: { deviceId: 'e2e' } } })).login.tokens.accessToken;
  const sub = `e2e-mob-${Date.now() % 1e6}`;
  await gql('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }', { i: { name: 'أكاديمية النجاح', subdomain: sub } }, token);
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
    args: [`--host-resolver-rules=${HOST_RULES}`],
  });
  const results = [];
  try {
    const ids = await seed(token, sub);
    const P = `/platform/${sub}`;
    const PAGES = [
      ['platforms', '/platform'], ['platform-new', '/platform/new'], ['profile', '/profile'], ['wallet-account', '/wallet'],
      ['affiliate', '/affiliate'], ['affiliate-analytics', '/affiliate/analytics'], ['community', '/community'], ['community-new', '/community/new'], ['community-mine', '/community/mine'],
      ['home', P], ['analytics', `${P}/analytics`], ['apps', `${P}/apps`], ['apps-whatsapp', `${P}/apps/whatsapp`], ['apps-zoom', `${P}/apps/meetings/zoom`],
      ['billing', `${P}/billing`], ['wallet', `${P}/wallet`],
      ['blog', `${P}/blog`], ['blog-post', `${P}/blog/${ids.post}`], ['blog-new', `${P}/blog/new`], ['blog-authors', `${P}/blog/authors`], ['blog-categories', `${P}/blog/categories`],
      ['courses', `${P}/courses`], ['course', `${P}/courses/${ids.course}`], ['coupons', `${P}/courses/coupons`], ['offers', `${P}/courses/offers`], ['reviews', `${P}/courses/reviews`], ['schedule', `${P}/courses/schedule`],
      ['exams', `${P}/exams`], ['exam', `${P}/exams/${ids.exam}`], ['banks', `${P}/exams/banks`], ['bank', `${P}/exams/banks/${ids.bank}`],
      ['media', `${P}/media`],
      ['paper', `${P}/paper`], ['paper-reports', `${P}/paper/reports`], ['paper-review', `${P}/paper/review`], ['paper-upload', `${P}/paper/upload`],
      ['payments', `${P}/payments`], ['payment-methods', `${P}/payments/methods`], ['payments-recovery', `${P}/payments/recovery`], ['payments-review', `${P}/payments/review`],
      ['settings', `${P}/settings`], ['settings-general', `${P}/settings/general`], ['settings-address', `${P}/settings/address`], ['settings-domains', `${P}/settings/domains`],
      ['settings-languages', `${P}/settings/languages`], ['settings-legal', `${P}/settings/legal`], ['settings-legal-privacy', `${P}/settings/legal/privacy`],
      ['settings-notifications', `${P}/settings/notifications`], ['settings-team', `${P}/settings/team`], ['settings-translations', `${P}/settings/translations`], ['settings-danger', `${P}/settings/danger`],
      ['students', `${P}/students`], ['at-risk', `${P}/students/at-risk`], ['certificates', `${P}/students/certificates`], ['groups', `${P}/students/groups`], ['group', `${P}/students/groups/${ids.group}`],
      ['guardians', `${P}/students/guardians`], ['leak', `${P}/students/leak`], ['sharing', `${P}/students/sharing`],
      ['theme', `${P}/theme`], ['menus', `${P}/theme/menus`],
    ].filter(([name, path]) => !ONLY || name.includes(ONLY) || path.includes(ONLY));

    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${DASHBOARD}/login`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.getByText('البريد الإلكتروني', { exact: true }).click({ timeout: 180000 });
    await page.locator('input[type=text], input[type=email]').first().fill(EMAIL);
    await page.locator('input[name=password]').fill(PASSWORD);
    await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 90000 });

    for (const [name, path] of PAGES) {
      const errors = [];
      const onError = (error) => errors.push(error.message.slice(0, 160));
      page.on('pageerror', onError);
      const res = await page.goto(DASHBOARD + path, { waitUntil: 'domcontentloaded', timeout: 180000 }).catch((error) => ({ status: () => `ERR ${error.message.slice(0, 60)}` }));
      await page.waitForTimeout(4500);
      await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }).catch(() => {});
      const info = await page.evaluate(() => {
        const width = innerWidth;
        const out = [];
        for (const el of document.querySelectorAll('body *')) {
          const box = el.getBoundingClientRect();
          if (!box.width || (box.right <= width + 1 && box.left >= -1)) continue;
          let scrolled = false;
          for (let p = el.parentElement; p && p !== document.body && p.dataset.slot !== 'sidebar-inset'; p = p.parentElement) {
            const style = getComputedStyle(p);
            if (/(auto|scroll)/.test(style.overflowX)) { scrolled = true; break; }
          }
          if (scrolled || /^(fixed|absolute)$/.test(getComputedStyle(el).position) || el.closest('svg')) continue;
          out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 4).join('.')} [${Math.round(box.left)}→${Math.round(box.right)}]`);
          if (out.length >= 4) break;
        }
        return { overflow: document.documentElement.scrollWidth > width + 1, scrollWidth: document.documentElement.scrollWidth, offenders: out, h1: document.querySelector('h1')?.textContent?.trim().slice(0, 40) ?? '' };
      }).catch(() => ({}));
      await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }).catch(() => {});
      page.off('pageerror', onError);
      results.push({ name, path, status: res?.status?.(), ...info, errors });
      console.log(`${info.overflow ? '✗' : '✓'} ${name} ${res?.status?.()} ${info.h1 ?? ''}${info.overflow ? ` scroll=${info.scrollWidth} ${info.offenders.join(' | ')}` : ''}${errors.length ? ` ERR ${errors.join(' | ')}` : ''}`);
    }

    fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
    fs.writeFileSync(
      `${OUT}/index.html`,
      `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:10px;padding:10px;align-items:flex-start">${results
        .map((r) => `<figure style="margin:0;width:390px;background:#fff"><figcaption style="font:12px sans-serif;padding:4px">${r.name}</figcaption><img src="${r.name}.png" style="width:390px;display:block"></figure>`)
        .join('')}</body>`,
    );
  } finally {
    await browser.close();
    await gql('mutation{ deletePlatform { success } }', null, token, sub).catch(() => undefined);
  }
})();
