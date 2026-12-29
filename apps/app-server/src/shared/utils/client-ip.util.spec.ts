import { normalizeIp, parseTrustProxy, resolveClientIp } from './client-ip.util';

describe('normalizeIp', () => {
  it('IPv4 جوّه IPv6 بيرجع IPv4', () => expect(normalizeIp('::ffff:41.33.1.2')).toBe('41.33.1.2'));
  it('IPv6 زي ما هو', () => expect(normalizeIp('2001:db8::1')).toBe('2001:db8::1'));
  it('مش عنوان = null', () => expect(normalizeIp('not-an-ip')).toBeNull());
  it('فاضي = null', () => expect(normalizeIp('  ')).toBeNull());
});

describe('resolveClientIp', () => {
  const secret = 'relay-secret-123';

  it('من غير سرّ مضبوط: عنوان الاتصال، والهيدر بيتجاهل', () =>
    expect(resolveClientIp({ socketIp: '10.0.0.5', relayIp: '1.2.3.4', relayKey: 'anything', secret: '' })).toBe('10.0.0.5'));

  it('السرّ مطابق: عنوان الزائر من سيرفرنا', () =>
    expect(resolveClientIp({ socketIp: '10.0.0.5', relayIp: '1.2.3.4', relayKey: secret, secret })).toBe('1.2.3.4'));

  it('السرّ غلط: عنوان الاتصال — زائر مايقدرش يزوّر عنوانه', () =>
    expect(resolveClientIp({ socketIp: '41.33.1.2', relayIp: '1.2.3.4', relayKey: 'guess', secret })).toBe('41.33.1.2'));

  it('سرّ بطول مختلف مابيرميش', () =>
    expect(resolveClientIp({ socketIp: '41.33.1.2', relayIp: '1.2.3.4', relayKey: 'x', secret })).toBe('41.33.1.2'));

  it('السرّ مطابق والعنوان مش صالح: عنوان الاتصال', () =>
    expect(resolveClientIp({ socketIp: '10.0.0.5', relayIp: '1.2.3.4, 5.6.7.8', relayKey: secret, secret })).toBe('10.0.0.5'));

  it('هيدر متكرّر بياخد أول قيمة', () =>
    expect(resolveClientIp({ socketIp: null, relayIp: ['1.2.3.4', '9.9.9.9'], relayKey: [secret], secret })).toBe('1.2.3.4'));

  it('مفيش أي عنوان = null', () => expect(resolveClientIp({ socketIp: undefined, relayIp: null, relayKey: null, secret })).toBeNull());
});

describe('parseTrustProxy', () => {
  it('الافتراضي الشبكات الخاصّة', () => expect(parseTrustProxy(undefined)).toBe('loopback, linklocal, uniquelocal'));
  it('رقم = عدد البروكسيات', () => expect(parseTrustProxy('2')).toBe(2));
  it('true/false', () => {
    expect(parseTrustProxy('true')).toBe(true);
    expect(parseTrustProxy('false')).toBe(false);
  });
  it('قايمة نطاقات زي ما هي', () => expect(parseTrustProxy('loopback, 173.245.48.0/20')).toBe('loopback, 173.245.48.0/20'));
});
