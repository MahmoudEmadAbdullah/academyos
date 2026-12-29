import { normalizeCardInput, readStudentCard, signStudentCard, verifyStudentCardSig } from './student-card.util';

const P = '65f0c0ffee0000000000aaaa';
const S = 'secret';

describe('بطاقة الطالب', () => {
  const token = signStudentCard(P, '100047', 3, S);

  it('أرقام بس وبطول ثابت', () => {
    expect(token).toMatch(/^\d{18}$/);
    expect(token.startsWith('10004703')).toBe(true);
  });

  it('بتتقري وتتحقّق', () => {
    const card = readStudentCard(token)!;
    expect(card).toEqual({ code: '100047', version: 3, sig: token.slice(8) });
    expect(verifyStudentCardSig(P, card, S)).toBe(true);
  });

  it('الأرقام الهندي والمسافات من القارئ أو الكتابة بإيد', () => {
    const arabic = token.replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));
    expect(normalizeCardInput(`${arabic.slice(0, 6)} ${arabic.slice(6)}`)).toBe(token);
    expect(readStudentCard(arabic)).toEqual(readStudentCard(token));
  });

  it('منصّة تانية أو رقم طالب تاني أو إصدار تاني = توقيع غلط', () => {
    const card = readStudentCard(token)!;
    expect(verifyStudentCardSig('65f0c0ffee0000000000bbbb', card, S)).toBe(false);
    expect(verifyStudentCardSig(P, { ...card, code: '100055' }, S)).toBe(false);
    expect(verifyStudentCardSig(P, { ...card, version: 4 }, S)).toBe(false);
    expect(verifyStudentCardSig(P, card, 'other')).toBe(false);
  });

  it('أي رقم اتغيّر في التوقيع بيترفض', () => {
    const card = readStudentCard(token)!;
    const flipped = card.sig.replace(/^./, (d) => String((Number(d) + 1) % 10));
    expect(verifyStudentCardSig(P, { ...card, sig: flipped }, S)).toBe(false);
  });

  it('شكل غلط = مش بطاقة', () => {
    expect(readStudentCard('100047')).toBeNull();
    expect(readStudentCard('abc')).toBeNull();
    expect(readStudentCard(`${token}1234567890`)).toBeNull();
  });
});
