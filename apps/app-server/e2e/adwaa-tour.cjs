const { chromium } = require('playwright-core');
const fs = require('fs');
const out = process.argv[2];
const phase = process.argv[3] || 'progress';
const only = process.argv[4];
const S = JSON.parse(fs.readFileSync(__dirname + '/.adwaa-tour.json', 'utf8'));
const E = S.examPhases;
const PAGES = phase === 'done'
  ? [
      ['course-done', `/courses/${S.owned}`, true],
      ['cert', `/certificates/${S.certificate}`, false],
      ['cert-print', `/certificates/${S.certificate}`, false, 'print'],
      ['account-done', '/account', true],
    ]
  : [
      ['home', '/', false],
      ['plans', '/plans', false],
      ['course-locked', `/courses/${S.locked}`, true],
      ['course-owned', `/courses/${S.owned}`, true],
      ['lesson-video', `/courses/${S.owned}/${S.videoLesson}`, true],
      ['lesson-text', `/courses/${S.owned}/${S.textLesson}`, true],
      ['checkout', `/checkout?course=${S.locked}&offer=${S.monthOffer}`, true],
      ['checkout-all', `/checkout?course=${S.locked}&offer=${S.allOffer}`, true],
      ['exams', '/account/exams', true],
      ['exam-upcoming', `/account/exams/${E.upcoming}`, true],
      ['exam-ready', `/account/exams/${E.ready}`, true],
      ['exam-running', `/account/exams/${E.running}`, true],
      ['exam-done', `/account/exams/${E.done}`, true],
      ['practice', '/account/practice', true],
    ];
const ORIGIN = 'http://e2e-courses.lvh.me:3100';
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
    args: ['--host-resolver-rules=MAP *.lvh.me 172.30.32.1, MAP localhost 172.30.32.1', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  for (const [name, path, auth, media] of PAGES) {
    if (only && !only.split(',').includes(name)) continue;
    for (const [suffix, w, h] of [['', 1440, 900], ['-m', 390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const cookies = S.preview ? [{ name: 'academyos_preview', value: S.preview, domain: 'e2e-courses.lvh.me', path: '/' }] : [];
      if (auth) cookies.push({ name: 'academyos_student', value: S.student, domain: 'e2e-courses.lvh.me', path: '/' });
      await ctx.addCookies(cookies);
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
      p.on('console', (m) => m.type() === 'error' && !/WebSocket|hmr|favicon/i.test(m.text()) && errs.push(m.text().slice(0, 160)));
      if (media) await p.emulateMedia({ media });
      const res = await p.goto(ORIGIN + path, { waitUntil: 'networkidle', timeout: 120000 }).catch((e) => ({ status: () => 'ERR ' + e.message.slice(0, 80) }));
      await p.addStyleTag({ content: '*{animation-timeline:auto!important} .adw-heading,.adw-poster,.adw-stats,.adw-cell,.adw-person,.adw-quote,.adw-plan,.adw-final{animation:none!important} nextjs-portal{display:none!important}' }).catch(() => {});
      await p.waitForTimeout(name.startsWith('lesson-video') ? 5000 : 1200);
      const info = await p.evaluate(() => ({
        adwaa: !!document.querySelector('.adw-root'),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        h1: document.querySelector('h1')?.textContent?.trim().slice(0, 50) ?? '',
      })).catch(() => ({}));
      console.log(`${name}${suffix}`, res.status(), p.url().replace(ORIGIN, ''), JSON.stringify(info), errs.slice(0, 2).join(' | '));
      await p.screenshot({ path: `${out}/${name}${suffix}.png`, fullPage: true });
      await ctx.close();
    }
  }
  await browser.close();
})();
