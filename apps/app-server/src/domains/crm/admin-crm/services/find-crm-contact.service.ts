import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CRM_ACTIVITY_EDIT_WINDOW_MS } from 'src/shared/constants';
import { adminSubscriptionState, daysLeft, type AdminSubscriptionState } from 'src/domains/billing/admin-billing/utils/subscription-state.util';
import { CrmActivity, CrmActivityDocument } from '../../crm/schemas/crm-activity.schema';
import { CrmContact, CrmContactDocument } from '../../crm/schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { CrmInbound, CrmInboundDocument } from '../../crm/schemas/crm-inbound.schema';
import { CrmTask, CrmTaskDocument } from '../../crm/schemas/crm-task.schema';
import { contactNotFound, contactScope, type CrmActor } from '../utils/crm-actor.util';
import { PresentCrmContactsService, type ContactLean, type CrmContactRow, type CrmPersonRef } from './present-crm-contacts.service';
import { presentDeal, presentTask, type CrmDealView, type CrmTaskView } from './crm-views';
import { CrmActivityKind, CrmActivityOutcome, CrmInboundKind } from '@academyos/constants';
import { SubscriptionStatus } from '@academyos/enums';

export interface CrmPlatformCard {
  id: string;
  name: string;
  subdomain: string;
  status: string;
  createdAt: Date | null;
  stage: string | null;
  coursesPublished: number | null;
  studentsTotal: number | null;
  subscription: { planName: string | null; state: AdminSubscriptionState; daysLeft: number; endsAt: Date; autoRenew: boolean } | null;
}

export interface CrmActivityView {
  id: string;
  kind: CrmActivityKind;
  outcome: CrmActivityOutcome | null;
  body: string;
  at: Date;
  actor: CrmPersonRef;
  edited: boolean;
  editable: boolean;
  dealId: string | null;
}

export interface CrmContactDetail {
  contact: CrmContactRow;
  qualification: { segment: string | null; students: string | null; problem: string | null; decisionMaker: boolean | null };
  notes: string;
  sourceDetail: { heardFrom: string | null; campaign: string | null; medium: string | null; referral: string | null };
  history: { at: Date; by: CrmPersonRef | null; field: string; from: string | null; to: string | null; reason: string | null }[];
  account: { createdAt: Date | null; lastSeen: Date | null; phoneVerified: boolean; emailVerified: boolean } | null;
  platforms: CrmPlatformCard[];
  payments: { at: Date; kind: string; cashMinor: number | null; platformId: string | null; reversed: boolean }[];
  inbounds: { kind: CrmInboundKind; topic: string | null; at: Date }[];
  activities: CrmActivityView[];
  tasks: CrmTaskView[];
  deals: CrmDealView[];
}

type HistoryRow = { at: Date; by: Types.ObjectId | null; field: string; from: string | null; to: string | null; reason: string | null };

@Injectable()
export class FindCrmContactService {
  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmActivity.name) private readonly activityModel: Model<CrmActivityDocument>,
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    @InjectModel(CrmInbound.name) private readonly inboundModel: Model<CrmInboundDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly presentCrmContactsService: PresentCrmContactsService,
  ) {}

  async visible(actor: CrmActor, id: string): Promise<ContactLean> {
    if (!Types.ObjectId.isValid(id)) throw contactNotFound();
    const contact = await this.contactModel.findOne({ _id: new Types.ObjectId(id), mergedInto: null, ...contactScope(actor) }).lean<ContactLean>();
    if (!contact) throw contactNotFound();
    return contact;
  }

  async execute(actor: CrmActor, id: string, now = new Date()): Promise<CrmContactDetail> {
    const contact = await this.visible(actor, id);
    const userId = contact.user ?? null;

    const [row, account, platforms, payments, inbounds, activities, tasks, deals] = await Promise.all([
      this.presentCrmContactsService.execute([contact], now).then((rows) => rows[0]),
      userId
        ? this.connection.collection('users').findOne({ _id: userId }, { projection: { createdAt: 1, lastSeen: 1, phoneVerified: 1, emailVerified: 1 } })
        : null,
      userId ? this.platforms(userId, now) : [],
      userId
        ? this.connection.collection('marketing_conversions').find({ user: userId }).sort({ at: -1 }).limit(50).toArray()
        : [],
      this.inboundModel.find({ contact: contact._id }).sort({ at: -1 }).limit(50).lean(),
      this.activityModel.find({ contact: contact._id }).sort({ at: -1 }).limit(200).lean(),
      this.taskModel.find({ contact: contact._id, status: 'open' }).sort({ dueAt: 1 }).lean(),
      this.dealModel.find({ contact: contact._id }).sort({ createdAt: -1 }).lean(),
    ]);

    const history = (contact.history ?? []) as HistoryRow[];
    const names = await this.presentCrmContactsService.names([
      ...activities.map((activity) => activity.actor),
      ...tasks.map((task) => task.assignee),
      ...deals.map((deal) => deal.owner).filter((owner): owner is Types.ObjectId => !!owner),
      ...history.map((change) => change.by).filter((by): by is Types.ObjectId => !!by),
      ...history.filter((change) => change.field === 'owner').flatMap((change) => [change.from, change.to]).filter((value): value is string => !!value && Types.ObjectId.isValid(value)).map((value) => new Types.ObjectId(value)),
    ]);
    const person = (id: Types.ObjectId | null | undefined): CrmPersonRef | null => (id ? { id: String(id), name: names.get(String(id)) ?? '' } : null);

    return {
      contact: row,
      qualification: {
        segment: contact.qualification?.segment ?? null,
        students: contact.qualification?.students ?? null,
        problem: contact.qualification?.problem ?? null,
        decisionMaker: contact.qualification?.decisionMaker ?? null,
      },
      notes: contact.notes ?? '',
      sourceDetail: {
        heardFrom: contact.sourceDetail?.heardFrom ?? null,
        campaign: contact.sourceDetail?.campaign ?? null,
        medium: contact.sourceDetail?.medium ?? null,
        referral: contact.sourceDetail?.referral ?? null,
      },
      history: history.slice(-50).reverse().map((change) => ({
        at: change.at,
        by: person(change.by),
        field: change.field,
        from: change.field === 'owner' && change.from ? (names.get(change.from) ?? change.from) : change.from,
        to: change.field === 'owner' && change.to ? (names.get(change.to) ?? change.to) : change.to,
        reason: change.reason ?? null,
      })),
      account: account
        ? {
            createdAt: (account.createdAt as Date) ?? null,
            lastSeen: (account.lastSeen as Date) ?? null,
            phoneVerified: account.phoneVerified === true,
            emailVerified: account.emailVerified === true,
          }
        : null,
      platforms,
      payments: payments.map((payment) => ({
        at: payment.at as Date,
        kind: String(payment.kind),
        cashMinor: actor.billing ? Number(payment.cashMinor) : null,
        platformId: payment.platform ? String(payment.platform) : null,
        reversed: !!payment.reversedAt,
      })),
      inbounds: inbounds.map((inbound) => ({ kind: inbound.kind, topic: inbound.topic ?? null, at: inbound.at })),
      activities: activities.map((activity) => ({
        id: String(activity._id),
        kind: activity.kind,
        outcome: activity.outcome ?? null,
        body: activity.body,
        at: activity.at,
        actor: person(activity.actor)!,
        edited: (activity.edits ?? []).length > 0,
        editable: activity.actor.equals(actor.id) && now.getTime() - activity.at.getTime() <= CRM_ACTIVITY_EDIT_WINDOW_MS,
        dealId: activity.deal ? String(activity.deal) : null,
      })),
      tasks: tasks.map((task) => presentTask(task, names, now)),
      deals: deals.map((deal) => presentDeal(deal, names, actor)),
    };
  }

  private async platforms(owner: Types.ObjectId, now: Date): Promise<CrmPlatformCard[]> {
    const rows = await this.connection
      .collection('platforms')
      .find({ owner, deleted: { $ne: true } }, { projection: { name: 1, subdomain: 1, status: 1, createdAt: 1 } })
      .sort({ createdAt: 1 })
      .toArray();
    if (!rows.length) return [];
    const ids = rows.map((row) => row._id);
    const [health, metrics, subscriptions] = await Promise.all([
      this.connection.model('PlatformHealth').collection.find({ platform: { $in: ids } }, { projection: { platform: 1, stage: 1 } }).toArray(),
      this.connection.model('PlatformMetrics').collection.find({ platform: { $in: ids } }, { projection: { platform: 1, coursesPublished: 1, studentsTotal: 1 } }).toArray(),
      this.connection
        .collection('subscriptions')
        .find({ platform: { $in: ids }, status: { $in: [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE] } })
        .project({ platform: 1, period: 1, endsAt: 1, autoRenew: 1, 'planSnapshot.name': 1 })
        .toArray(),
    ]);
    const by = (list: Record<string, any>[]) => new Map(list.map((item) => [String(item.platform), item]));
    const healthBy = by(health);
    const metricsBy = by(metrics);
    const subscriptionBy = by(subscriptions);
    return rows.map((row) => {
      const sub = subscriptionBy.get(String(row._id));
      const stats = metricsBy.get(String(row._id));
      return {
        id: String(row._id),
        name: String(row.name ?? ''),
        subdomain: String(row.subdomain ?? ''),
        status: String(row.status ?? ''),
        createdAt: (row.createdAt as Date) ?? null,
        stage: (healthBy.get(String(row._id))?.stage as string) ?? null,
        coursesPublished: stats ? Number(stats.coursesPublished ?? 0) : null,
        studentsTotal: stats ? Number(stats.studentsTotal ?? 0) : null,
        subscription: sub
          ? {
              planName: (sub.planSnapshot?.name?.ar as string) ?? null,
              state: adminSubscriptionState({ period: (sub.period as string) ?? null, endsAt: sub.endsAt as Date }, now),
              daysLeft: daysLeft(sub.endsAt as Date, now),
              endsAt: sub.endsAt as Date,
              autoRenew: sub.autoRenew !== false,
            }
          : null,
      };
    });
  }
}
