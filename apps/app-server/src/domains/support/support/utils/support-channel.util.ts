import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { SUPPORT_CHANNEL_VALUE_MAX } from 'src/shared/constants';
import { arabicToEnglishNumbers, normalizeEmail } from 'src/shared/utils/phone.util';
import { SupportChannelKind } from '@academyos/constants';

export type ChannelValueResult = { ok: true; value: string } | { ok: false; error: string };

export function normalizeChannelValue(kind: SupportChannelKind, raw: string): ChannelValueResult {
  const value = raw.trim();
  if (!value) return { ok: false, error: 'قيمة وسيلة التواصل مطلوبة' };
  if (value.length > SUPPORT_CHANNEL_VALUE_MAX) return { ok: false, error: 'قيمة وسيلة التواصل أطول من المسموح' };

  switch (kind) {
    case 'phone':
    case 'whatsapp': {
      const parsed = parsePhoneNumberFromString(arabicToEnglishNumbers(value), 'EG');
      return parsed?.isValid() ? { ok: true, value: parsed.number } : { ok: false, error: 'رقم الهاتف غير صالح' };
    }
    case 'email': {
      const email = normalizeEmail(value);
      return email ? { ok: true, value: email } : { ok: false, error: 'البريد الإلكتروني غير صالح' };
    }
    case 'address':
      return { ok: true, value };
    default: {
      const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
      try {
        const url = new URL(withProtocol);
        if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) throw new Error();
        return { ok: true, value: url.toString() };
      } catch {
        return { ok: false, error: 'الرابط غير صالح' };
      }
    }
  }
}
