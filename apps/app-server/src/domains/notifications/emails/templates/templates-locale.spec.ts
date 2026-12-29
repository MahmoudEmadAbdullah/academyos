import { noticeEmail } from './notice.template';
import { otpEmail, otpSubject } from './otp.template';
import { OtpPurpose } from '@academyos/enums';

describe('قوالب البريد باللغتين', () => {
  it('رمز الدخول بالإنجليزي من الشمال لليمين', () => {
    const html = otpEmail({ code: '12345', brandName: 'Academy', purpose: OtpPurpose.REGISTER, locale: 'en' });
    expect(html).toContain('lang="en" dir="ltr"');
    expect(html).toContain('Use this code to finish signing in.');
    expect(html).toContain('Do not share this code with anyone.');
    expect(otpSubject('Academy', OtpPurpose.REGISTER, 'en')).toBe('Your sign-in code · Academy');
  });

  it('من غير لغة = العربي زي الأول', () => {
    const html = otpEmail({ code: '12345', brandName: 'أكاديمية', purpose: OtpPurpose.REGISTER });
    expect(html).toContain('lang="ar" dir="rtl"');
    expect(otpSubject('أكاديمية', OtpPurpose.REGISTER)).toBe('رمز الدخول · أكاديمية');
  });

  it('الإشعار بياخد اتجاه لغته', () => {
    const html = noticeEmail({ brandName: 'Academy', title: 'Hi', lines: ['x'], locale: 'en' });
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('align="left"');
  });
});
