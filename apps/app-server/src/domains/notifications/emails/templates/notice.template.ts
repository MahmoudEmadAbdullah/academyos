import { EMAIL_COLORS, EMAIL_FONT, emailLayout, escapeHtml } from './layout.template';

export interface NoticeEmailInput {
  brandName: string;
  logoUrl?: string | null;
  title: string;
  lines: string[];
  action?: { label: string; url: string } | null;
  locale?: string;
  house?: boolean;
}

export function noticeEmail({ brandName, logoUrl, title, lines, action, locale, house = false }: NoticeEmailInput): string {
  const C = EMAIL_COLORS;

  const paragraphs = lines
    .map(
      (line) => `
    <p style="margin:0 0 14px;font:400 15.5px/1.8 ${EMAIL_FONT};color:${C.muted};">
      ${escapeHtml(line)}
    </p>`,
    )
    .join('');

  const buttonBg = house ? C.primary : C.ink;
  const button = action
    ? `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:14px 0 4px;">
      <tr>
        <td bgcolor="${buttonBg}" style="background:${buttonBg};border-radius:12px;">
          <a href="${escapeHtml(action.url)}" style="display:inline-block;padding:14px 30px;font:700 15px/1 ${EMAIL_FONT};color:#ffffff;text-decoration:none;border-radius:12px;">
            ${escapeHtml(action.label)}
          </a>
        </td>
      </tr>
    </table>`
    : '';

  const body = `
    <h1 style="margin:0 0 14px;font:700 24px/1.4 ${EMAIL_FONT};color:${C.ink};">
      ${escapeHtml(title)}
    </h1>${paragraphs}${button}`;

  return emailLayout({ brandName, logoUrl, body, locale, house, preheader: lines[0] });
}
