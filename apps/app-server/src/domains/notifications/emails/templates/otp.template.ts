import { EMAIL_COLORS, EMAIL_FONT, HOUSE, emailLayout, escapeHtml } from './layout.template';
import { OtpPurpose } from '@academyos/enums';

export interface OtpEmailInput {
  code: string;
  brandName: string;
  logoUrl?: string | null;
  purpose?: OtpPurpose;
  minutes?: number;
  locale?: string;
  house?: boolean;
}

type OtpCopy = { subject: string; title: string; line: string };

const COPY_EN: Record<string, OtpCopy> = {
  [OtpPurpose.REGISTER]: {
    subject: 'Your sign-in code',
    title: 'Your sign-in code',
    line: 'Use this code to finish signing in.',
  },
  [OtpPurpose.ADD_IDENTIFIER]: {
    subject: 'Confirm your email',
    title: 'Confirm your email',
    line: 'Use this code to confirm that this email belongs to you.',
  },
  [OtpPurpose.RESET_PASSWORD]: {
    subject: 'Password reset code',
    title: 'Reset your password',
    line: 'Use this code to create a new password.',
  },
};

const COPY: Record<string, OtpCopy> = {
  [OtpPurpose.REGISTER]: {
    subject: 'رمز الدخول',
    title: 'رمز الدخول',
    line: 'استخدم هذا الرمز لإتمام تسجيل الدخول.',
  },
  [OtpPurpose.ADD_IDENTIFIER]: {
    subject: 'تأكيد البريد',
    title: 'تأكيد بريدك',
    line: 'استخدم هذا الرمز لتأكيد أن هذا البريد يخصّك.',
  },
  [OtpPurpose.RESET_PASSWORD]: {
    subject: 'رمز تغيير كلمة المرور',
    title: 'تغيير كلمة المرور',
    line: 'استخدم هذا الرمز لإنشاء كلمة مرور جديدة.',
  },
};

const copyOf = (purpose: OtpPurpose | undefined, locale?: string): OtpCopy => {
  const table = locale === 'en' ? COPY_EN : COPY;
  return (purpose && table[purpose]) ?? table[OtpPurpose.REGISTER];
};

export const otpSubject = (brandName: string, purpose?: OtpPurpose, locale?: string): string =>
  `${copyOf(purpose, locale).subject} · ${brandName}`;

export function otpEmail({
  code,
  brandName,
  logoUrl,
  purpose,
  minutes = 5,
  locale,
  house = false,
}: OtpEmailInput): string {
  const copy = copyOf(purpose, locale);
  const en = locale === 'en';
  const C = EMAIL_COLORS;

  const box = house
    ? { bg: C.primarySoft, border: C.primaryLine, digits: C.primaryDeep }
    : { bg: '#F7F9FC', border: C.line, digits: C.ink };

  const validity = en ? 'Valid for ' + minutes + ' minutes' : 'صالح لمدة ' + minutes + ' دقائق';
  const ignore = en
    ? 'If you did not request this code, you can safely ignore this message — nothing will change in your account.'
    : 'إن لم تكن أنت من طلب هذا الرمز، تجاهل الرسالة بأمان — لن يتغيّر شيء في حسابك.';
  const houseName = '<span dir="ltr" style="white-space:nowrap;">' + HOUSE.name + '</span>';
  const never = house
    ? en
      ? ' The ' + houseName + ' team will never ask you for it.'
      : ' فريق ' + houseName + ' لن يطلبه منك أبدًا.'
    : '';
  const share = escapeHtml(en ? 'Do not share this code with anyone.' : 'لا تشارك هذا الرمز مع أي شخص.') + never;

  const body = `
    <h1 style="margin:0 0 10px;font:700 24px/1.35 ${EMAIL_FONT};color:${C.ink};">
      ${escapeHtml(copy.title)}
    </h1>
    <p style="margin:0 0 26px;font:400 15.5px/1.7 ${EMAIL_FONT};color:${C.muted};">
      ${escapeHtml(copy.line)}
    </p>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" dir="ltr" bgcolor="${box.bg}" style="background:${box.bg};border:1.5px dashed ${box.border};border-radius:14px;padding:24px 12px 22px;">
          <div style="font:700 38px/1 ${EMAIL_FONT};letter-spacing:14px;color:${box.digits};padding-left:14px;">${escapeHtml(code)}</div>
        </td>
      </tr>
    </table>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td align="center" style="padding:14px 0 0;font:600 13px/1.6 ${EMAIL_FONT};color:${C.muted};">
          <span style="display:inline-block;width:7px;height:7px;border-radius:7px;background:${C.coral};vertical-align:middle;"></span>
          &nbsp;${validity}
        </td>
      </tr>
    </table>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:26px;">
      <tr>
        <td bgcolor="${C.coralSoft}" style="background:${C.coralSoft};border-radius:12px;padding:14px 18px;font:600 13.5px/1.7 ${EMAIL_FONT};color:${C.coralInk};">
          ${share}
        </td>
      </tr>
    </table>

    <p style="margin:18px 0 0;font:400 13.5px/1.8 ${EMAIL_FONT};color:${C.muted};">
      ${escapeHtml(ignore)}
    </p>`;

  return emailLayout({
    brandName,
    logoUrl,
    body,
    locale,
    house,
    preheader: en
      ? 'Your code is ' + code + ' — valid for ' + minutes + ' minutes.'
      : 'رمزك ' + code + ' — صالح لمدة ' + minutes + ' دقائق.',
  });
}
