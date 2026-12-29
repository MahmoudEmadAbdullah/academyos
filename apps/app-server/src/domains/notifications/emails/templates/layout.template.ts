export interface EmailLayoutInput {
  brandName: string;
  logoUrl?: string | null;
  body: string;
  footnote?: string;
  locale?: string;
  house?: boolean;
  preheader?: string;
}

const COLORS = {
  ink: '#121824',
  muted: '#535E6F',
  faint: '#838D9C',
  line: '#DFE5ED',
  page: '#F0F4F9',
  card: '#ffffff',
  primary: '#0568E9',
  primaryDeep: '#002966',
  primarySoft: '#F3F7FE',
  primaryLine: '#C4DBFE',
  coral: '#F87A60',
  coralSoft: '#FFE4DF',
  coralInk: '#BC442C',
};

const FONT = "'Segoe UI',Tahoma,Arial,sans-serif";

export const HOUSE = {
  name: 'AcademyOS',
  nameAr: 'أكاديمي أو إس',
  site: 'https://academyos.example',
  siteLabel: 'academyos.example',
  support: 'support@academyos.example',
  logoUrl: process.env.EMAIL_LOGO_URL || 'https://academyos.example/brand/email-mark.png',
};

export function emailLayout({
  brandName,
  logoUrl,
  body,
  footnote,
  locale,
  house = false,
  preheader,
}: EmailLayoutInput): string {
  const year = new Date().getFullYear();
  const en = locale === 'en';
  const dir = en ? 'ltr' : 'rtl';
  const start = en ? 'left' : 'right';
  const end = en ? 'right' : 'left';

  const header = house ? houseHeader() : platformHeader(brandName, logoUrl, start, end);
  const footer = house ? houseFooter(en, year, footnote) : platformFooter(brandName, year, footnote);

  const accent = house
    ? `<tr>
          <td style="padding:0;font-size:0;line-height:0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td height="5" style="height:5px;background:${COLORS.primary};font-size:0;line-height:0;">&nbsp;</td>
                <td height="5" width="64" style="height:5px;width:64px;background:${COLORS.coral};font-size:0;line-height:0;">&nbsp;</td>
              </tr>
            </table>
          </td>
        </tr>`
    : `<tr><td height="4" style="height:4px;background:${COLORS.line};font-size:0;line-height:0;">&nbsp;</td></tr>`;

  return `<!doctype html>
<html lang="${en ? 'en' : 'ar'}" dir="${dir}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<title>${escapeHtml(house ? HOUSE.name : brandName)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.page};-webkit-text-size-adjust:100%;">
${
  preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${COLORS.page};">${escapeHtml(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>`
    : ''
}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${COLORS.page}" style="background:${COLORS.page};">
  <tr>
    <td align="center" style="padding:36px 14px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${COLORS.card};border:1px solid ${COLORS.line};border-radius:18px;overflow:hidden;box-shadow:0 8px 28px rgba(3,27,65,0.06);">
        ${accent}
        <tr>
          <td style="padding:28px 36px 0;" align="${start}" dir="${dir}">
            ${header}
          </td>
        </tr>
        <tr>
          <td style="padding:22px 36px 0;"><div style="height:1px;line-height:1px;font-size:0;background:${COLORS.line};">&nbsp;</div></td>
        </tr>
        <tr>
          <td style="padding:26px 36px 34px;font-family:${FONT};color:${COLORS.ink};" align="${start}" dir="${dir}">
            ${body}
          </td>
        </tr>
      </table>
      ${footer}
    </td>
  </tr>
</table>
</body>
</html>`;
}

function houseHeader(): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" dir="ltr">
              <tr>
                <td style="padding-right:10px;vertical-align:middle;">
                  <img src="${escapeHtml(HOUSE.logoUrl)}" alt="" width="40" height="40" style="display:block;border:0;outline:none;" />
                </td>
                <td style="vertical-align:middle;" dir="ltr" align="left">
                  <div style="font:400 24px/1 ${FONT};letter-spacing:-0.4px;color:${COLORS.ink};">academy<span style="font-weight:700;color:${COLORS.primary};">OS</span></div>
                  <div style="padding-top:5px;font:500 12px/1 ${FONT};color:${COLORS.muted};">${HOUSE.nameAr}</div>
                </td>
              </tr>
            </table>`;
}

function platformHeader(brandName: string, logoUrl: string | null | undefined, start: string, end: string): string {
  const logo = logoUrl
    ? `<td style="padding-${end}:12px;vertical-align:middle;"><img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brandName)}" width="48" height="48" style="display:block;border-radius:12px;border:0;" /></td>`
    : '';
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="${start}">
              <tr>
                ${logo}
                <td style="vertical-align:middle;font:700 18px/1.3 ${FONT};color:${COLORS.ink};">
                  ${escapeHtml(brandName)}
                </td>
              </tr>
            </table>`;
}

function houseFooter(en: boolean, year: number, footnote?: string): string {
  const tagline = en ? 'Your complete teaching platform' : 'منصّتك التعليمية المتكاملة';
  const auto = en
    ? 'This is an automated message — please do not reply to it.'
    : 'هذه رسالة آلية — من فضلك لا تردّ عليها.';
  const help = en ? 'Need help?' : 'محتاج مساعدة؟';

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr>
          <td align="center" style="padding:26px 12px 0;font:400 12.5px/1.8 ${FONT};color:${COLORS.muted};" dir="${en ? 'ltr' : 'rtl'}">
            ${footnote ? `<div style="padding-bottom:10px;font-weight:600;color:${COLORS.ink};">${escapeHtml(footnote)}</div>` : ''}
            <div>${help} <a href="mailto:${HOUSE.support}" style="color:${COLORS.primary};text-decoration:none;font-weight:600;">${HOUSE.support}</a></div>
            <div style="color:${COLORS.faint};">${auto}</div>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:18px 12px 0;">
            <div style="width:40px;height:3px;line-height:3px;font-size:0;background:${COLORS.coral};border-radius:3px;">&nbsp;</div>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:14px 12px 0;font:400 12px/1.8 ${FONT};color:${COLORS.faint};">
            <a href="${HOUSE.site}" style="color:${COLORS.ink};text-decoration:none;font-weight:700;">${HOUSE.name}</a>
            <span style="color:${COLORS.line};">&nbsp;|&nbsp;</span>${tagline}<br />
            <a href="${HOUSE.site}" style="color:${COLORS.faint};text-decoration:none;">${HOUSE.siteLabel}</a> &nbsp;·&nbsp; © ${year} ${HOUSE.name}
          </td>
        </tr>
      </table>`;
}

function platformFooter(brandName: string, year: number, footnote?: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr>
          <td align="center" style="padding:22px 12px 0;font:400 12.5px/1.8 ${FONT};color:${COLORS.muted};">
            ${footnote ? `<div style="padding-bottom:6px;font-weight:600;color:${COLORS.ink};">${escapeHtml(footnote)}</div>` : ''}
            <span dir="ltr">© ${year} ${escapeHtml(brandName)}</span>
          </td>
        </tr>
      </table>`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const EMAIL_COLORS = COLORS;
export const EMAIL_FONT = FONT;
