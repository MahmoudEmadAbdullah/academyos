import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CRM_STAGE_PROBABILITY } from 'src/shared/constants';
import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { resolveOverviewRange } from 'src/shared/utils/day-series.util';
import { CrmActivity, CrmActivityDocument } from '../../crm/schemas/crm-activity.schema';
import { CrmContact, CrmContactDocument } from '../../crm/schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { CrmRep, CrmRepDocument } from '../../crm/schemas/crm-rep.schema';
import { businessMinutesBetween, median, ratio } from '../../crm/utils/crm.util';
import type { CrmActor } from '../utils/crm-actor.util';
import {
  CRM_ACTIVITY_KINDS,
  CRM_CONTACT_SOURCES,
  CRM_LOST_REASONS,
  CrmDealStage,
} from '@academyos/constants';

export const CRM_MIN_SAMPLE = 20;

export interface CrmFunnel {
  contacts: number;
  assigned: number;
  touched: number;
  withinSla: number;
  reached: number;
  paid: number;
  firstTouchMedianMinutes: number | null;
  slaRate: number | null;
  reachRate: number | null;
  paidRate: number | null;
}

export interface CrmDealsSummary {
  won: number;
  lost: number;
  winRate: number | null;
  wonCashMinor: number | null;
  sourcedCashMinor: number | null;
  influencedCashMinor: number | null;
  lostByReason: { reason: string; count: number }[];
  openCount: number;
  openAmountMinor: number;
  openWeightedMinor: number;
}

export interface CrmRepReport {
  userId: string;
  name: string;
  funnel: CrmFunnel;
  activities: number;
  won: number;
  lost: number;
  winRate: number | null;
  wonCashMinor: number | null;
}

export interface CrmReport {
  from: string;
  to: string;
  minSample: number;
  funnel: CrmFunnel;
  bySource: { source: string; funnel: CrmFunnel }[];
  activities: { kind: string; count: number; reached: number }[];
  deals: CrmDealsSummary;
  reps: CrmRepReport[];
}

type CohortRow = {
  _id: Types.ObjectId;
  user: Types.ObjectId | null;
  owner: Types.ObjectId | null;
  source: string;
  createdAt: Date;
  firstTouchAt: Date | null;
  slaDueAt: Date | null;
  lastReachedAt: Date | null;
};

@Injectable()
export class CrmReportService {
  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmActivity.name) private readonly activityModel: Model<CrmActivityDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    @InjectModel(CrmRep.name) private readonly repModel: Model<CrmRepDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(actor: CrmActor, input: { from?: string | null; to?: string | null }, now = new Date()): Promise<CrmReport> {
    const range = resolveOverviewRange(input.from, input.to, now);
    const from = range.days[0];
    const to = range.days[range.days.length - 1];
    const window = { $gte: startOfCairoDay(from), $lt: endOfCairoDay(to) };
    const mine = actor.team ? {} : { owner: actor.id };

    const [cohort, activities, closed, open] = await Promise.all([
      this.contactModel
        .find({ createdAt: window, mergedInto: null, internal: false, ...mine })
        .select('user owner source createdAt firstTouchAt slaDueAt lastReachedAt')
        .lean<CohortRow[]>(),
      this.activityModel
        .find({ at: window, ...(actor.team ? {} : { actor: actor.id }) })
        .select('actor kind outcome')
        .lean(),
      this.dealModel.find({ closedAt: window, status: { $in: ['won', 'lost'] }, ...mine }).select('owner status lostReason wonAmountMinor attribution reversedAt').lean(),
      this.dealModel.aggregate<{ _id: CrmDealStage; count: number; amount: number }>([
        { $match: { status: 'open', ...mine } },
        { $group: { _id: '$stage', count: { $sum: 1 }, amount: { $sum: { $ifNull: ['$amountMinor', 0] } } } },
      ]),
    ]);

    const paidUsers = await this.paidAfter(cohort);
    const funnelOf = (rows: CohortRow[]) => this.funnel(rows, paidUsers);

    const repIds = actor.team ? (await this.repModel.find().select('user').lean()).map((rep) => rep.user) : [actor.id];
    const names = new Map(
      (await this.connection.collection('users').find({ _id: { $in: repIds } }, { projection: { fullname: 1 } }).toArray()).map((user) => [String(user._id), String(user.fullname ?? '')]),
    );

    return {
      from,
      to,
      minSample: CRM_MIN_SAMPLE,
      funnel: funnelOf(cohort),
      bySource: CRM_CONTACT_SOURCES.map((source) => ({ source, funnel: funnelOf(cohort.filter((row) => row.source === source)) })),
      activities: CRM_ACTIVITY_KINDS.map((kind) => {
        const rows = activities.filter((activity) => activity.kind === kind);
        return { kind, count: rows.length, reached: rows.filter((activity) => activity.outcome === 'connected' || activity.outcome === 'replied').length };
      }),
      deals: this.deals(closed, open, actor.billing),
      reps: repIds.map((id) => {
        const key = String(id);
        const deals = closed.filter((deal) => String(deal.owner) === key);
        const summary = this.deals(deals, [], actor.billing);
        return {
          userId: key,
          name: names.get(key) ?? '',
          funnel: funnelOf(cohort.filter((row) => String(row.owner) === key)),
          activities: activities.filter((activity) => String(activity.actor) === key && activity.kind !== 'note').length,
          won: summary.won,
          lost: summary.lost,
          winRate: summary.winRate,
          wonCashMinor: summary.wonCashMinor,
        };
      }),
    };
  }

  private funnel(rows: CohortRow[], paidUsers: ReadonlySet<string>): CrmFunnel {
    const touched = rows.filter((row) => row.firstTouchAt);
    const withinSla = touched.filter((row) => !row.slaDueAt || row.firstTouchAt! <= row.slaDueAt).length;
    const reached = rows.filter((row) => row.lastReachedAt).length;
    const paid = rows.filter((row) => row.user && paidUsers.has(String(row.user))).length;
    return {
      contacts: rows.length,
      assigned: rows.filter((row) => row.owner).length,
      touched: touched.length,
      withinSla,
      reached,
      paid,
      firstTouchMedianMinutes: median(touched.map((row) => businessMinutesBetween(row.createdAt, row.firstTouchAt!))),
      slaRate: ratio(withinSla, rows.length),
      reachRate: ratio(reached, rows.length),
      paidRate: ratio(paid, rows.length),
    };
  }

  private deals(
    closed: { status: string; lostReason?: string | null; wonAmountMinor?: number | null; attribution?: string | null; reversedAt?: Date | null }[],
    open: { _id: CrmDealStage; count: number; amount: number }[],
    billing: boolean,
  ): CrmDealsSummary {
    const won = closed.filter((deal) => deal.status === 'won' && !deal.reversedAt);
    const lost = closed.filter((deal) => deal.status === 'lost');
    const counted = lost.filter((deal) => deal.lostReason !== 'bad_data');
    const cash = (list: typeof won) => (billing ? list.reduce((sum, deal) => sum + (deal.wonAmountMinor ?? 0), 0) : null);
    const openAmount = open.reduce((sum, row) => sum + row.amount, 0);
    return {
      won: won.length,
      lost: lost.length,
      winRate: ratio(won.length, won.length + counted.length),
      wonCashMinor: cash(won.filter((deal) => deal.attribution !== 'none')),
      sourcedCashMinor: cash(won.filter((deal) => deal.attribution === 'sourced')),
      influencedCashMinor: cash(won.filter((deal) => deal.attribution === 'influenced')),
      lostByReason: CRM_LOST_REASONS.map((reason) => ({ reason, count: lost.filter((deal) => deal.lostReason === reason).length })).filter((row) => row.count),
      openCount: open.reduce((sum, row) => sum + row.count, 0),
      openAmountMinor: openAmount,
      openWeightedMinor: Math.round(open.reduce((sum, row) => sum + row.amount * (CRM_STAGE_PROBABILITY[row._id] ?? 0), 0)),
    };
  }

  private async paidAfter(rows: CohortRow[]): Promise<Set<string>> {
    const users = rows.filter((row) => row.user);
    if (!users.length) return new Set();
    const first = await this.connection
      .collection('marketing_conversions')
      .aggregate<{ _id: Types.ObjectId; at: Date }>([
        { $match: { user: { $in: users.map((row) => row.user) }, reversedAt: null } },
        { $group: { _id: '$user', at: { $max: '$at' } } },
      ])
      .toArray();
    const latest = new Map(first.map((row) => [String(row._id), row.at]));
    return new Set(users.filter((row) => (latest.get(String(row.user)) ?? new Date(0)) >= row.createdAt).map((row) => String(row.user)));
  }
}
