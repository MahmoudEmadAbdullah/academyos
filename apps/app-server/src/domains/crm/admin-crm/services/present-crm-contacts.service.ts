import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { daysLeft } from 'src/domains/billing/admin-billing/utils/subscription-state.util';
import type { CrmContact } from '../../crm/schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { crmLifecycle } from '../../crm/utils/crm.util';
import { CrmContactSource, CrmDealKind, CrmDealStage, CrmLifecycle } from '@academyos/constants';
import { SubscriptionStatus } from '@academyos/enums';

export type ContactLean = CrmContact & { _id: Types.ObjectId; createdAt?: Date };

export interface CrmPersonRef {
  id: string;
  name: string;
}

export interface CrmContactRow {
  id: string;
  userId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  source: CrmContactSource;
  owner: CrmPersonRef | null;
  assignedAt: Date | null;
  lifecycle: CrmLifecycle;
  daysLeft: number | null;
  planName: string | null;
  platformsCount: number;
  firstTouchAt: Date | null;
  lastTouchAt: Date | null;
  nextTaskAt: Date | null;
  slaDueAt: Date | null;
  slaOverdue: boolean;
  waitingSince: Date | null;
  waitingDueAt: Date | null;
  openDeal: { id: string; kind: CrmDealKind; stage: CrmDealStage; amountMinor: number | null } | null;
  archived: boolean;
  createdAt: Date | null;
}

type SubscriptionRow = { platform: Types.ObjectId; period: string | null; endsAt: Date; planSnapshot?: { name?: { ar?: string; en?: string } } };

@Injectable()
export class PresentCrmContactsService {
  constructor(
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(contacts: ContactLean[], now = new Date()): Promise<CrmContactRow[]> {
    if (!contacts.length) return [];
    const userIds = contacts.map((contact) => contact.user).filter((id): id is Types.ObjectId => !!id);
    const ownerIds = contacts.map((contact) => contact.owner).filter((id): id is Types.ObjectId => !!id);

    const [names, platforms, paid, deals] = await Promise.all([
      this.names(ownerIds),
      userIds.length
        ? this.connection.collection('platforms').find({ owner: { $in: userIds }, deleted: { $ne: true } }, { projection: { owner: 1 } }).toArray()
        : [],
      userIds.length ? this.connection.collection('marketing_conversions').distinct('user', { user: { $in: userIds }, reversedAt: null }) : [],
      this.dealModel
        .find({ contact: { $in: contacts.map((contact) => contact._id) }, status: 'open' })
        .select('contact kind stage amountMinor createdAt')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const platformsByUser = new Map<string, Types.ObjectId[]>();
    for (const platform of platforms) {
      const key = String(platform.owner);
      platformsByUser.set(key, [...(platformsByUser.get(key) ?? []), platform._id as Types.ObjectId]);
    }
    const subscriptions = platforms.length
      ? await this.connection
          .collection('subscriptions')
          .find<SubscriptionRow>(
            { platform: { $in: platforms.map((platform) => platform._id) }, status: { $in: [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE] } },
            { projection: { platform: 1, period: 1, endsAt: 1, 'planSnapshot.name': 1 } },
          )
          .toArray()
      : [];
    const subscriptionByPlatform = new Map(subscriptions.map((row) => [String(row.platform), row]));
    const paidUsers = new Set(paid.map(String));
    const dealByContact = new Map<string, (typeof deals)[number]>();
    for (const deal of deals) if (!dealByContact.has(String(deal.contact))) dealByContact.set(String(deal.contact), deal);

    return contacts.map((contact) => {
      const owned = contact.user ? (platformsByUser.get(String(contact.user)) ?? []) : [];
      const best = this.bestSubscription(owned.map((id) => subscriptionByPlatform.get(String(id))).filter((row): row is SubscriptionRow => !!row), now);
      const lifecycle = crmLifecycle({ hasUser: !!contact.user, subscription: best, everPaid: !!contact.user && paidUsers.has(String(contact.user)) }, now);
      const deal = dealByContact.get(String(contact._id));
      return {
        id: String(contact._id),
        userId: contact.user ? String(contact.user) : null,
        name: contact.name,
        phone: contact.phone ?? null,
        email: contact.email ?? null,
        source: contact.source,
        owner: contact.owner ? { id: String(contact.owner), name: names.get(String(contact.owner)) ?? '' } : null,
        assignedAt: contact.assignedAt ?? null,
        lifecycle,
        daysLeft: best && best.endsAt > now ? daysLeft(best.endsAt, now) : null,
        planName: best?.planSnapshot?.name?.ar ?? null,
        platformsCount: owned.length,
        firstTouchAt: contact.firstTouchAt ?? null,
        lastTouchAt: contact.lastTouchAt ?? null,
        nextTaskAt: contact.nextTaskAt ?? null,
        slaDueAt: contact.slaDueAt ?? null,
        slaOverdue: !contact.firstTouchAt && !!contact.slaDueAt && contact.slaDueAt <= now,
        waitingSince: contact.waitingSince ?? null,
        waitingDueAt: contact.waitingDueAt ?? null,
        openDeal: deal ? { id: String(deal._id), kind: deal.kind, stage: deal.stage, amountMinor: deal.amountMinor ?? null } : null,
        archived: contact.archived,
        createdAt: contact.createdAt ?? null,
      };
    });
  }

  async names(ids: Types.ObjectId[]): Promise<Map<string, string>> {
    if (!ids.length) return new Map();
    const unique = [...new Set(ids.map(String))].map((id) => new Types.ObjectId(id));
    const rows = await this.connection.collection('users').find({ _id: { $in: unique } }, { projection: { fullname: 1 } }).toArray();
    return new Map(rows.map((row) => [String(row._id), String(row.fullname ?? '')]));
  }

  private bestSubscription(rows: SubscriptionRow[], now: Date): SubscriptionRow | null {
    const live = rows.filter((row) => row.endsAt > now);
    const pick = (list: SubscriptionRow[]) => [...list].sort((a, b) => b.endsAt.getTime() - a.endsAt.getTime())[0] ?? null;
    return pick(live.filter((row) => row.period)) ?? pick(live) ?? pick(rows);
  }
}
