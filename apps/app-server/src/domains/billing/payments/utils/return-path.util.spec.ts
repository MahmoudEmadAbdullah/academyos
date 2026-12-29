import { paymentReturnTarget, safeAppReturnUrl, safeReturnPath } from './return-path.util';

describe('safeReturnPath', () => {
  it.each([
    ['/wallet'],
    ['/platform/my-academy/billing'],
    ['/platform/my-academy/courses/6adf84144a71f609c6bc7ab1'],
  ])('مسار جوّه الداشبورد مقبول: %s', (path) => {
    expect(safeReturnPath(path)).toBe(path);
  });

  it.each([
    ['//evil.com'],
    ['/\\evil.com'],
    ['https://evil.com/wallet'],
    ['wallet'],
    ['/wallet?x=1'],
    ['/wallet#top'],
    ['/%2f%2fevil.com'],
    ['/%5cevil.com'],
    ['/platform/../../etc'],
    ['/' + 'a'.repeat(250)],
    [''],
    [null],
    [undefined],
  ])('مرفوض ← null: %s', (path) => {
    expect(safeReturnPath(path as string | null | undefined)).toBeNull();
  });
});

describe('paymentReturnTarget', () => {
  const origin = 'https://app.academyos.test';

  it('بيرجع للصفحة اللي بدأ منها بالدفعة', () => {
    expect(paymentReturnTarget(origin, '/platform/x/billing', 'p1')).toBe('https://app.academyos.test/platform/x/billing?payment=p1');
  });

  it('من غير مسار أو بمسار مرفوض ← المحفظة', () => {
    expect(paymentReturnTarget(origin, null, 'p1')).toBe('https://app.academyos.test/wallet?payment=p1');
    expect(paymentReturnTarget(origin, '//evil.com', 'p1')).toBe('https://app.academyos.test/wallet?payment=p1');
  });

  it('من غير معرّف دفعة ← الصفحة بس', () => {
    expect(paymentReturnTarget(origin, '/platform/x/billing', null)).toBe('https://app.academyos.test/platform/x/billing');
  });
});

describe('safeAppReturnUrl', () => {
  const schemes = ['academyos', 'exp'];

  it.each([
    ['academyos://teacher/billing'],
    ['academyos:///teacher/billing'],
    ['exp://192.168.100.4:8081/--/teacher/billing'],
  ])('رابط تطبيق من القايمة مقبول: %s', (url) => {
    expect(safeAppReturnUrl(url, schemes)).toBe(url);
  });

  it.each([
    ['https://evil.com/x'],
    ['http://evil.com'],
    ['javascript://alert(1)'],
    ['otherapp://teacher/billing'],
    ['academyos://teacher/billing?x=1'],
    ['academyos://teacher/billing#top'],
    ['academyos://teacher/../x'],
    ['academyos://%2f%2fevil'],
    ['academyos://teacher billing'],
    ['academyos://' + 'a'.repeat(300)],
    ['teacher/billing'],
    [''],
    [null],
    [undefined],
  ])('مرفوض ← null: %s', (url) => {
    expect(safeAppReturnUrl(url as string | null | undefined, schemes)).toBeNull();
  });

  it('http(s) مرفوض حتى لو اتكتب في القايمة بالغلط', () => {
    expect(safeAppReturnUrl('https://evil.com', ['https', 'academyos'])).toBeNull();
  });
});

describe('paymentReturnTarget — التطبيق', () => {
  const origin = 'https://app.academyos.test';
  const app = (url: string | null) => ({ url, schemes: ['academyos'] });

  it('رابط تطبيق مقبول بيغلب الداشبورد', () => {
    expect(paymentReturnTarget(origin, '/platform/x/billing', 'p1', app('academyos://teacher/billing'))).toBe('academyos://teacher/billing?payment=p1');
  });

  it('رابط تطبيق مرفوض ← الداشبورد زي الأول', () => {
    expect(paymentReturnTarget(origin, '/platform/x/billing', 'p1', app('https://evil.com'))).toBe('https://app.academyos.test/platform/x/billing?payment=p1');
    expect(paymentReturnTarget(origin, null, 'p1', app(null))).toBe('https://app.academyos.test/wallet?payment=p1');
  });
});
