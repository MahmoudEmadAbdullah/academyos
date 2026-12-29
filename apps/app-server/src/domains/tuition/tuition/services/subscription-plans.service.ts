import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Offer, OfferDocument } from 'src/domains/commerce/offers/schemas/offer.schema';
import { startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionPrice, TuitionPriceDocument } from '../schemas/tuition-price.schema';
import { cairoMonth, monthDays } from '../utils/tuition.util';
import { TuitionSettingsService } from './tuition-settings.service';
import { EntitlementSource } from '@academyos/enums';

const DAY_MS = 86_400_000;

@Injectable()
export class SubscriptionPlansService {
  constructor(
    @InjectModel(Offer.name) private readonly offers: Model<OfferDocument>,
    @InjectModel(TuitionPrice.name) private readonly prices: Model<TuitionPriceDocument>,
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly settingsService: TuitionSettingsService,
  ) {}

  async execute(platformId: string, now = new Date()) {
    const platform = new Types.ObjectId(platformId);
    const { graceDays } = await this.settingsService.get(platformId);
    const month = cairoMonth(now);
    const previous = cairoMonth(new Date(startOfCairoDay(monthDays(month).first).getTime() - DAY_MS));

    const [offers, prices, offerCounts, chargeRows] = await Promise.all([
      this.offers.find({ platform, deleted: false }).sort({ position: 1 }).populate('course', 'title').populate('courses', 'title').lean(),
      this.prices.find({ platform }).populate('course', 'title').populate('group', 'name').lean(),
      this.connection
        .collection('entitlements')
        .aggregate<{ _id: Types.ObjectId; active: number; expiring: number }>([
          { $match: { platform, source: EntitlementSource.PURCHASE, revokedAt: null, order: { $ne: null }, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] } },
          { $lookup: { from: 'orders', localField: 'order', foreignField: '_id', as: 'o', pipeline: [{ $project: { offer: 1 } }] } },
          { $unwind: '$o' },
          {
            $group: {
              _id: '$o.offer',
              active: { $sum: 1 },
              expiring: { $sum: { $cond: [{ $and: [{ $ne: ['$endsAt', null] }, { $lte: ['$endsAt', new Date(now.getTime() + 7 * DAY_MS)] }] }, 1, 0] } },
            },
          },
        ])
        .toArray(),
      this.charges
        .find({ platform, subscription: null, month: { $in: [previous, month] }, course: { $ne: null } })
        .select('student course group kind month amountMinor discountMinor paidMinor needsDecision createdAt')
        .lean(),
    ]);

    const offerCount = new Map(offerCounts.map((row) => [String(row._id), row]));
    const named = (value: unknown, field: 'title' | 'name') => {
      const row = value as { _id: unknown; title?: string; name?: string } | null;
      return row ? { _id: String(row._id), name: (row[field] as string) ?? '—' } : null;
    };

    const ownPriced = new Set(prices.filter((row) => row.group).map((row) => `${String((row.course as { _id?: unknown })?._id ?? row.course)}:${String((row.group as { _id?: unknown })?._id ?? row.group)}`));
    const centerPlans = prices.map((price) => {
      const courseId = String((price.course as { _id?: unknown })?._id ?? price.course);
      const groupId = price.group ? String((price.group as { _id?: unknown })?._id ?? price.group) : null;
      const mine = chargeRows.filter(
        (row) =>
          String(row.course) === courseId &&
          row.kind === price.kind &&
          (groupId ? String(row.group) === groupId : !ownPriced.has(`${courseId}:${String(row.group)}`)),
      );
      const subscribers = new Set(mine.filter((row) => row.month === month || row.kind === 'session').map((row) => String(row.student)));
      const overdue = new Set(
        mine
          .filter((row) => !row.needsDecision && row.amountMinor - row.discountMinor - row.paidMinor > 0)
          .filter((row) => {
            const since = row.kind === 'monthly' && row.month ? startOfCairoDay(monthDays(row.month).first) : ((row as { createdAt?: Date }).createdAt ?? now);
            return since.getTime() + graceDays * DAY_MS <= now.getTime();
          })
          .map((row) => String(row.student)),
      );
      return {
        id: String(price._id),
        course: named(price.course, 'title'),
        group: named(price.group, 'name'),
        kind: price.kind,
        amountMinor: price.amountMinor,
        subscribers: subscribers.size,
        overdue: overdue.size,
      };
    });

    const sitePlans = offers.map((offer) => ({
      id: String(offer._id),
      title: offer.title,
      scope: offer.scope,
      courses: (offer.course ? [offer.course] : (offer.courses ?? [])).map((row) => named(row, 'title')).filter((row): row is { _id: string; name: string } => Boolean(row)),
      priceMinor: offer.priceMinor,
      durationDays: offer.durationDays ?? null,
      active: offer.active,
      subscribers: offerCount.get(String(offer._id))?.active ?? 0,
      expiring: offerCount.get(String(offer._id))?.expiring ?? 0,
    }));
    return { graceDays, sitePlans, centerPlans };
  }
}
