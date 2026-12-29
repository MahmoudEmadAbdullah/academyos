import { impersonationState } from './find-impersonation-grants.service';

const NOW = new Date('2026-10-12T12:00:00Z');
const at = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

describe('impersonationState', () => {
  it('رمز صالح ماتستعملش ← pending', () => {
    expect(impersonationState({ redeemedAt: null, expiresAt: at(1) }, null, NOW)).toEqual({ state: 'pending', endedAt: null });
  });

  it('رمز خلص من غير استعمال ← unused', () => {
    expect(impersonationState({ redeemedAt: null, expiresAt: at(-1) }, null, NOW).state).toBe('unused');
  });

  it('جلسة مفتوحة ← active', () => {
    expect(impersonationState({ redeemedAt: at(-5), expiresAt: at(-4) }, { revokedAt: null, absoluteExpiresAt: at(25) }, NOW).state).toBe('active');
  });

  it('اتقفلت يدويًّا ← ended بوقت القفل', () => {
    expect(impersonationState({ redeemedAt: at(-20), expiresAt: at(-19) }, { revokedAt: at(-3), absoluteExpiresAt: at(10) }, NOW)).toEqual({
      state: 'ended',
      endedAt: at(-3),
    });
  });

  it('خلص وقتها ← ended بسقفها', () => {
    expect(impersonationState({ redeemedAt: at(-40), expiresAt: at(-39) }, { revokedAt: null, absoluteExpiresAt: at(-10) }, NOW)).toEqual({
      state: 'ended',
      endedAt: at(-10),
    });
  });

  it('سجلّ الجلسة اتشال بعد مدّة الاحتفاظ ← ended من غير وقت', () => {
    expect(impersonationState({ redeemedAt: at(-9999), expiresAt: at(-9998) }, null, NOW)).toEqual({ state: 'ended', endedAt: null });
  });
});
