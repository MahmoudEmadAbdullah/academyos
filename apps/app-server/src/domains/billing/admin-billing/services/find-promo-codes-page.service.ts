import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { PromoCode, PromoCodeDocument } from '../../promo-codes/schemas/promo-code.schema';
import { PromoDiscountKind, PromoState, SubscriptionPeriod } from '@academyos/enums';

export interface FindPromoCodesPageInput {
  search?: string | null;
  state?: PromoState | null;
  page?: number;
  limit?: number;
}

export interface PromoCodeRow {
  _id: string;
  code: string;
  description: string;
  kind: PromoDiscountKind;
  value: number;
  plans: string[];
  periods: SubscriptionPeriod[];
  maxUses: number | null;
  usedCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
  createdAt?: Date;
}

export interface PromoCodesPage {
  data: PromoCodeRow[];
  pagination: { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

const MAX_LIMIT = 100;
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function promoStateQuery(state: PromoState, now: Date): FilterQuery<PromoCodeDocument> {
  const notEnded = { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] };
  const underCap = { $or: [{ maxUses: null }, { $expr: { $lt: ['$usedCount', '$maxUses'] } }] };
  const started = { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] };

  switch (state) {
    case PromoState.INACTIVE:
      return { active: false };
    case PromoState.EXPIRED:
      return { active: true, endsAt: { $ne: null, $lte: now } };
    case PromoState.EXHAUSTED:
      return { active: true, maxUses: { $ne: null }, $and: [notEnded, { $expr: { $gte: ['$usedCount', '$maxUses'] } }] };
    case PromoState.SCHEDULED:
      return { active: true, startsAt: { $gt: now }, $and: [notEnded, underCap] };
    default:
      return { active: true, $and: [notEnded, underCap, started] };
  }
}

@Injectable()
export class FindPromoCodesPageService {
  constructor(@InjectModel(PromoCode.name) private readonly model: Model<PromoCodeDocument>) {}

  async execute(input: FindPromoCodesPageInput): Promise<PromoCodesPage> {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 20)));
    const now = new Date();

    const filter: FilterQuery<PromoCodeDocument> = { deleted: false };
    const and: FilterQuery<PromoCodeDocument>[] = [];

    const search = String(input.search ?? '').trim().slice(0, 60);
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      and.push({ $or: [{ code: pattern }, { description: pattern }] });
    }
    if (input.state) and.push(promoStateQuery(input.state, now));
    if (and.length) filter.$and = and;

    const [rows, totalItems] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.model.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return {
      data: rows.map((row) => ({
        _id: String(row._id),
        code: row.code,
        description: row.description ?? '',
        kind: row.kind,
        value: row.value,
        plans: row.plans ?? [],
        periods: row.periods ?? [],
        maxUses: row.maxUses ?? null,
        usedCount: row.usedCount ?? 0,
        startsAt: row.startsAt ?? null,
        endsAt: row.endsAt ?? null,
        active: Boolean(row.active),
        createdAt: row.createdAt,
      })),
      pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }
}
