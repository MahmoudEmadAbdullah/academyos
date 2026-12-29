import { readProfileToken, signProfileToken, verifyProfileToken } from './profile-share.util';

const ID = '6abd6b3f18f86d8e730631ed';
const SECRET = 'test-secret';

describe('profile share token', () => {
  it('الرابط بيتحقّق بنفس الإصدار', () => {
    const token = signProfileToken(ID, 0, SECRET);
    expect(readProfileToken(token)?.accountId).toBe(ID);
    expect(verifyProfileToken(token, 0, SECRET)).toBe(true);
  });

  it('رابط جديد (إصدار أعلى) بيبطّل القديم', () => {
    const old = signProfileToken(ID, 0, SECRET);
    expect(verifyProfileToken(old, 1, SECRET)).toBe(false);
    expect(verifyProfileToken(signProfileToken(ID, 1, SECRET), 1, SECRET)).toBe(true);
  });

  it('حساب تاني بنفس التوقيع مايعدّيش', () => {
    const token = signProfileToken(ID, 0, SECRET);
    const forged = token.replace(ID, '6abd6b3f18f86d8e730631ee');
    expect(verifyProfileToken(forged, 0, SECRET)).toBe(false);
  });

  it('سرّ مختلف مايعدّيش، والشكل الغلط null', () => {
    expect(verifyProfileToken(signProfileToken(ID, 0, SECRET), 0, 'other')).toBe(false);
    expect(readProfileToken('not-a-token')).toBeNull();
    expect(verifyProfileToken('', 0, SECRET)).toBe(false);
  });
});
