import { hashRefreshToken, parseRefreshToken, successorRefreshToken } from './refresh-token.util';

describe('successorRefreshToken', () => {
  beforeAll(() => {
    process.env.REFRESH_TOKEN_PEPPER ??= 'test-pepper';
  });

  it('نفس التوكن القديم ← نفس الجديد دايمًا (طلبين متزامنين بياخدوا نفس القيمة)', () => {
    expect(successorRefreshToken('s1', 'old-secret')).toEqual(successorRefreshToken('s1', 'old-secret'));
  });

  it('الجديد غير القديم، وغير جديد توكن تاني، وبنفس شكل التوكن', () => {
    const next = successorRefreshToken('s1', 'old-secret');
    expect(next.secret).not.toBe('old-secret');
    expect(next.secret).not.toBe(successorRefreshToken('s1', 'other-secret').secret);
    expect(parseRefreshToken(next.raw)).toEqual({ sessionId: 's1', secret: next.secret });
    expect(next.secret.length).toBeGreaterThanOrEqual(43);
  });

  it('السلسلة بتكمّل: جديد الجديد مختلف عن الاتنين', () => {
    const second = successorRefreshToken('s1', 'old-secret');
    const third = successorRefreshToken('s1', second.secret);
    expect(new Set([hashRefreshToken('old-secret'), hashRefreshToken(second.secret), hashRefreshToken(third.secret)]).size).toBe(3);
  });
});
