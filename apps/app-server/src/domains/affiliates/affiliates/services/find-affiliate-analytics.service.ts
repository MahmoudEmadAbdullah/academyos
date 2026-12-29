import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { OVERVIEW_TIMEZONE, fillSeries, resolveOverviewRange, sum } from 'src/shared/utils/day-series.util';
import { AffiliateClick, AffiliateClickDocument } from '../schemas/affiliate-click.schema';
import { AffiliateCode, AffiliateCodeDocument } from '../schemas/affiliate-code.schema';
import { AffiliateCommission, AffiliateCommissionDocument } from '../schemas/affiliate-commission.schema';
import { AffiliatePayout, AffiliatePayoutDocument } from '../schemas/affiliate-payout.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../schemas/affiliate-referral.schema';
import { AffiliateAccessService } from './affiliate-access.service';
import { AFFILIATE_PAYOUT_STATUSES, AffiliatePayoutStatus } from '@academyos/constants';

type DayRow = { _id: string; value: number };
type CodeRow = { _id: Types.ObjectId; value: number };

export interface AffiliateAnalyticsTotals {
  clicks: number;
  signups: number;
  subscribers: number;
  earnedMinor: number;
}

@Injectable()
export class FindAffiliateAnalyticsService {
  constructor(
    @InjectModel(AffiliateClick.name) private readonly clickModel: Model<AffiliateClickDocument>,
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    @InjectModel(AffiliatePayout.name) private readonly payoutModel: Model<AffiliatePayoutDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    private readonly affiliateAccessService: AffiliateAccessService,
  ) {}

  async execute(userId: string, from: string | null, to: string | null, now = new Date()) {
    const { days, previousDays } = resolveOverviewRange(from, to, now);
    const affiliate = await this.affiliateAccessService.find(userId);
    if (!affiliate) return null;

    const id = affiliate._id;
    const range = { $gte: startOfCairoDay(days[0]), $lt: endOfCairoDay(days[days.length - 1]) };
    const previous = { $gte: startOfCairoDay(previousDays[0]), $lt: endOfCairoDay(previousDays[previousDays.length - 1]) };
    const dayOf = (field: string) => ({ $dateToString: { format: '%Y-%m-%d', date: `$${field}`, timezone: OVERVIEW_TIMEZONE } });

    const [clicks, signups, subscribers, earned, previousTotals, codes, codeClicks, codeReferrals, codeEarned, payouts] = await Promise.all([
      this.clickModel.aggregate<DayRow>([{ $match: { affiliate: id, day: { $gte: days[0], $lte: days[days.length - 1] } } }, { $group: { _id: '$day', value: { $sum: 1 } } }]),
      this.referralModel.aggregate<DayRow>([{ $match: { affiliate: id, createdAt: range } }, { $group: { _id: dayOf('createdAt'), value: { $sum: 1 } } }]),
      this.referralModel.aggregate<DayRow>([
        { $match: { affiliate: id, createdAt: range, convertedAt: { $ne: null } } },
        { $group: { _id: dayOf('createdAt'), value: { $sum: 1 } } },
      ]),
      this.commissionModel.aggregate<DayRow>([
        { $match: { affiliate: id, kind: 'earned', reversedAt: null, createdAt: range } },
        { $group: { _id: dayOf('createdAt'), value: { $sum: '$amountMinor' } } },
      ]),
      this.previousTotals(id, previousDays, previous),
      this.codeModel.find({ affiliate: id }).sort({ createdAt: 1 }).lean(),
      this.clickModel.aggregate<CodeRow>([{ $match: { affiliate: id, day: { $gte: days[0], $lte: days[days.length - 1] } } }, { $group: { _id: '$code', value: { $sum: 1 } } }]),
      this.referralModel.aggregate<{ _id: Types.ObjectId; signups: number; subscribers: number }>([
        { $match: { affiliate: id, createdAt: range } },
        { $group: { _id: '$code', signups: { $sum: 1 }, subscribers: { $sum: { $cond: [{ $ne: ['$convertedAt', null] }, 1, 0] } } } },
      ]),
      this.commissionModel.aggregate<CodeRow>([
        { $match: { affiliate: id, kind: 'earned', reversedAt: null, createdAt: range } },
        { $lookup: { from: this.referralModel.collection.name, localField: 'referral', foreignField: '_id', as: 'ref' } },
        { $unwind: '$ref' },
        { $group: { _id: '$ref.code', value: { $sum: '$amountMinor' } } },
      ]),
      this.payoutModel.aggregate<{ _id: AffiliatePayoutStatus; count: number; amountMinor: number }>([
        { $match: { affiliate: id } },
        { $group: { _id: '$status', count: { $sum: 1 }, amountMinor: { $sum: '$amountMinor' } } },
      ]),
    ]);

    const series = {
      days,
      clicks: fillSeries(days, clicks),
      signups: fillSeries(days, signups),
      subscribers: fillSeries(days, subscribers),
      earnedMinor: fillSeries(days, earned),
    };
    const totals: AffiliateAnalyticsTotals = {
      clicks: sum(series.clicks),
      signups: sum(series.signups),
      subscribers: sum(series.subscribers),
      earnedMinor: sum(series.earnedMinor),
    };

    const byCode = <T extends { _id: Types.ObjectId }>(rows: T[]) => new Map(rows.map((row) => [String(row._id), row]));
    const clicksBy = byCode(codeClicks);
    const referralsBy = byCode(codeReferrals);
    const earnedBy = byCode(codeEarned);
    const payoutBy = new Map(payouts.map((row) => [row._id, row]));

    return {
      days,
      totals,
      previous: previousTotals,
      series,
      activeCodes: codes.filter((code) => code.active).length,
      totalCodes: codes.length,
      codes: codes.map((code) => ({
        _id: code._id,
        code: code.code,
        label: code.label ?? null,
        active: code.active,
        clicks: clicksBy.get(String(code._id))?.value ?? 0,
        signups: referralsBy.get(String(code._id))?.signups ?? 0,
        subscribers: referralsBy.get(String(code._id))?.subscribers ?? 0,
        earnedMinor: earnedBy.get(String(code._id))?.value ?? 0,
      })),
      payouts: AFFILIATE_PAYOUT_STATUSES.map((status) => ({
        status,
        count: payoutBy.get(status)?.count ?? 0,
        amountMinor: payoutBy.get(status)?.amountMinor ?? 0,
      })),
    };
  }

  private async previousTotals(id: Types.ObjectId, days: string[], range: { $gte: Date; $lt: Date }): Promise<AffiliateAnalyticsTotals> {
    const [clicks, signups, subscribers, earned] = await Promise.all([
      this.clickModel.countDocuments({ affiliate: id, day: { $gte: days[0], $lte: days[days.length - 1] } }),
      this.referralModel.countDocuments({ affiliate: id, createdAt: range }),
      this.referralModel.countDocuments({ affiliate: id, createdAt: range, convertedAt: { $ne: null } }),
      this.commissionModel.aggregate<{ total: number }>([
        { $match: { affiliate: id, kind: 'earned', reversedAt: null, createdAt: range } },
        { $group: { _id: null, total: { $sum: '$amountMinor' } } },
      ]),
    ]);
    return { clicks, signups, subscribers, earnedMinor: earned[0]?.total ?? 0 };
  }
}
