import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { MARKETING_NAME_MAX, MARKETING_NOTE_MAX, MARKETING_TAGS_MAX } from 'src/shared/constants';
import { isDay } from 'src/shared/utils/cairo-day.util';
import type { MarketingChange } from '../../marketing/schemas/history.schema';
import { MarketingErrorCode } from '@academyos/enums';

export const optionalText = (value: string | null | undefined, max = MARKETING_NOTE_MAX): string | null => {
  const text = typeof value === 'string' ? value.normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, max) : '';
  return text || null;
};

export function requiredName(value: string | null | undefined): string {
  const name = optionalText(value, MARKETING_NAME_MAX);
  if (!name || name.length < 2) throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'يُرجى كتابة اسم من حرفين على الأقل' });
  return name;
}

export function optionalDay(value: string | null | undefined): string | null {
  if (value == null || value === '') return null;
  if (!isDay(value)) throw new BadRequestException({ code: MarketingErrorCode.INVALID, message: 'التاريخ غير صحيح' });
  return value;
}

export function tagsOf(value: string[] | null | undefined): string[] {
  return [...new Set((value ?? []).map((tag) => optionalText(tag, 40)?.toLowerCase()).filter(Boolean) as string[])].slice(0, MARKETING_TAGS_MAX);
}

export const objectId = (value: string | null | undefined): Types.ObjectId | null =>
  value && Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null;

const show = (value: unknown): string | null => {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
};

export function diff<T extends object>(before: T, after: Partial<T>, by: Types.ObjectId, at = new Date()): MarketingChange[] {
  const changes: MarketingChange[] = [];
  for (const [field, value] of Object.entries(after)) {
    if (value === undefined) continue;
    const from = show((before as Record<string, unknown>)[field]);
    const to = show(value);
    if (from !== to) changes.push({ at, by, field, from, to });
  }
  return changes;
}
