import { GUARDIAN_OPT_OUT_WORDS } from 'src/shared/constants';
import { guardianContact, monthlyCopy, monthlyTemplateParams, resultCopy, resultTemplateParams } from './guardian-copy.util';
import { isOptOutReply, signGuardianToken, verifyGuardianToken } from './guardian-token.util';

describe('guardian copy', () => {
  const result = { student: 'محمد', exam: 'الفصل الثالث', platform: 'أكاديمية النور', contact: '01012345678', score: 17.5, maxScore: 20 };

  it('writes the result in both languages with the same numbers as the template', () => {
    expect(resultCopy(result, 'ar').lines[0]).toContain('١٧٫٥ / ٢٠');
    expect(resultCopy(result, 'en').lines[0]).toContain('17.5 / 20');
    expect(resultTemplateParams(result, 'en')).toEqual(['محمد', 'الفصل الثالث', 'أكاديمية النور', '17.5', '20', '01012345678']);
  });

  it('tells the parent whom to call: the platform number, or its site without one', () => {
    expect(guardianContact('+201012345678', 'https://x.academyos.example')).toBe('01012345678');
    expect(guardianContact(null, 'https://x.academyos.example')).toBe('https://x.academyos.example');
    expect(resultCopy(result, 'ar').lines).toContain('للاستفسار يُرجى التواصل مع أكاديمية النور على: 01012345678');
  });

  it('says plainly when there were no exams in the month', () => {
    const empty = { student: 'Ali', platform: 'P', contact: 'https://p.academyos.example', month: 'October 2026', exams: 0, average: null, practiceDays: 3 };
    expect(monthlyCopy(empty, 'en').lines[1]).toBe('Took no graded exams this month.');
    expect(monthlyTemplateParams(empty, 'en')[4]).toBe('—');
    expect(monthlyTemplateParams(empty, 'en')[6]).toBe('https://p.academyos.example');
    expect(monthlyCopy(empty, 'en').lines.at(-1)).toBe('For questions, please contact P at: https://p.academyos.example');
    expect(monthlyCopy({ ...empty, exams: 2, average: 0.82 }, 'en').lines[1]).toContain('82%');
  });
});

describe('guardian opt-out', () => {
  const account = '0123456789abcdef01234567';

  it('verifies its own token and rejects a forged or foreign one', () => {
    const token = signGuardianToken(account, 's1');
    expect(verifyGuardianToken(token, 's1')).toBe(account);
    expect(verifyGuardianToken(token, 's2')).toBeNull();
    expect(verifyGuardianToken(`${'f'.repeat(24)}.${token.split('.')[1]}`, 's1')).toBeNull();
    expect(verifyGuardianToken('x', 's1')).toBeNull();
  });

  it('reads stop words with diacritics, spaces and case', () => {
    expect(isOptOutReply(' إيقاف ', GUARDIAN_OPT_OUT_WORDS)).toBe(true);
    expect(isOptOutReply('STOP', GUARDIAN_OPT_OUT_WORDS)).toBe(true);
    expect(isOptOutReply('شكرًا', GUARDIAN_OPT_OUT_WORDS)).toBe(false);
  });
});
