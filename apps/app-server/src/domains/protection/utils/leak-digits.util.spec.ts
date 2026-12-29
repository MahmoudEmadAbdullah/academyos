import { leakDigits, matchLeakDigits } from './leak-digits.util';

const PHONE = '+201030919015';

describe('leakDigits', () => {
  it.each([
    ['+20 103 091 9015', '201030919015'],
    ['01030919015', '1030919015'],
    ['٠١٠٣٠٩١٩٠١٥', '1030919015'],
    ['abc', ''],
  ])('%s ← %s', (raw, digits) => expect(leakDigits(raw)).toBe(digits));
});

describe('matchLeakDigits', () => {
  it.each([
    ['الرقم الدولي كامل', '201030919015', 'exact'],
    ['الرقم المحلي (من غير الصفر)', '1030919015', 'exact'],
    ['آخر ستّ أرقام — اتقصّ من الشمال', '919015', 'exact'],
    ['جزء من النص — اتقصّ من الناحيتين', '030919', 'partial'],
    ['رقم واحد اتقرا غلط', '1030919815', 'fuzzy'],
  ])('%s', (_label, digits, expected) => {
    expect(matchLeakDigits(digits, PHONE)).toBe(expected);
  });

  it.each([
    ['أقل من أربع أرقام', '015'],
    ['رقمان غلط', '1030818015'],
    ['رقم غلط في أرقام قصيرة — مش كفاية للتقريب', '919815'],
    ['رقم تاني خالص', '1155512345'],
  ])('%s ← مفيش مطابقة', (_label, digits) => {
    expect(matchLeakDigits(digits, PHONE)).toBeNull();
  });

  it('طالب من غير رقم مابيطابقش', () => {
    expect(matchLeakDigits('919015', null)).toBeNull();
  });
});
