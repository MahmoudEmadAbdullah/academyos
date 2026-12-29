import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CRM_TRIAL_URGENT_DAYS } from 'src/shared/constants';
import { cairoDay, endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { CrmActivity, CrmActivityDocument } from '../../crm/schemas/crm-activity.schema';
import { CrmContact, CrmContactDocument } from '../../crm/schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { CrmTask, CrmTaskDocument } from '../../crm/schemas/crm-task.schema';
import type { CrmActor } from '../utils/crm-actor.util';
import { presentTask, type CrmTaskView } from './crm-views';
import { PresentCrmContactsService, type ContactLean, type CrmContactRow } from './present-crm-contacts.service';
import { SubscriptionStatus } from '@academyos/enums';

export interface CrmMyDay {
  urgent: CrmContactRow[];
  tasks: { task: CrmTaskView; contact: CrmContactRow }[];
  closingTrials: CrmContactRow[];
  untouched: CrmContactRow[];
  stats: { activitiesToday: number; reachedToday: number; openDeals: number; wonThisMonth: number; wonCashThisMonthMinor: number | null; pool: number };
}

const SECTION_MAX = 50;

@Injectable()
export class CrmMyDayService {
  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
    @InjectModel(CrmActivity.name) private readonly activityModel: Model<CrmActivityDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly presentCrmContactsService: PresentCrmContactsService,
  ) {}

  async execute(actor: CrmActor, now = new Date()): Promise<CrmMyDay> {
    const mine = { owner: actor.id, archived: false, mergedInto: null };
    const today = cairoDay(now);
    const dayStart = startOfCairoDay(today);
    const dayEnd = endOfCairoDay(today);
    const monthStart = startOfCairoDay(`${today.slice(0, 7)}-01`);

    const [urgentRows, tasks, untouchedRows, closingRows, activitiesToday, reachedToday, openDeals, won, pool] = await Promise.all([
      this.contactModel
        .find({ ...mine, $or: [{ waitingSince: { $ne: null }, waitingDueAt: { $lte: now } }, { firstTouchAt: null, slaDueAt: { $lte: now } }] })
        .sort({ waitingDueAt: 1, slaDueAt: 1 })
        .limit(SECTION_MAX)
        .lean<ContactLean[]>(),
      this.taskModel.find({ assignee: actor.id, status: 'open', dueAt: { $lt: dayEnd } }).sort({ dueAt: 1 }).limit(SECTION_MAX * 2).lean(),
      this.contactModel
        .find({ ...mine, firstTouchAt: null, $or: [{ slaDueAt: { $gt: now } }, { slaDueAt: null }] })
        .sort({ slaDueAt: 1 })
        .limit(SECTION_MAX)
        .lean<ContactLean[]>(),
      this.closingTrials(actor.id, now),
      this.activityModel.countDocuments({ actor: actor.id, at: { $gte: dayStart }, kind: { $ne: 'note' } }),
      this.activityModel.countDocuments({ actor: actor.id, at: { $gte: dayStart }, outcome: { $in: ['connected', 'replied'] } }),
      this.dealModel.countDocuments({ owner: actor.id, status: 'open' }),
      this.dealModel
        .find({ owner: actor.id, status: 'won', reversedAt: null, closedAt: { $gte: monthStart }, attribution: { $in: ['sourced', 'influenced'] } })
        .select('wonAmountMinor')
        .lean(),
      actor.all ? this.contactModel.countDocuments({ owner: null, archived: false, mergedInto: null, internal: false }) : Promise.resolve(0),
    ]);

    const taskContacts = await this.contactModel.find({ _id: { $in: tasks.map((task) => task.contact) } }).lean<ContactLean[]>();
    const all = [...urgentRows, ...untouchedRows, ...closingRows, ...taskContacts];
    const unique = [...new Map(all.map((contact) => [String(contact._id), contact])).values()];
    const rows = new Map((await this.presentCrmContactsService.execute(unique, now)).map((row) => [row.id, row]));
    const names = await this.presentCrmContactsService.names(tasks.map((task) => task.assignee));

    const seen = new Set<string>();
    const take = (list: ContactLean[]) =>
      list
        .map((contact) => String(contact._id))
        .filter((id) => !seen.has(id) && (seen.add(id), true))
        .map((id) => rows.get(id)!)
        .filter(Boolean);
    const urgent = take(urgentRows);
    const closingTrials = take(closingRows).filter((row) => row.lifecycle === 'trial');

    return {
      urgent,
      tasks: tasks.map((task) => ({ task: presentTask(task, names, now), contact: rows.get(String(task.contact))! })).filter((item) => item.contact),
      closingTrials,
      untouched: take(untouchedRows),
      stats: {
        activitiesToday,
        reachedToday,
        openDeals,
        wonThisMonth: won.length,
        wonCashThisMonthMinor: actor.billing ? won.reduce((sum, deal) => sum + (deal.wonAmountMinor ?? 0), 0) : null,
        pool,
      },
    };
  }

  private async closingTrials(owner: Types.ObjectId, now: Date): Promise<ContactLean[]> {
    const horizon = new Date(now.getTime() + CRM_TRIAL_URGENT_DAYS * 24 * 60 * 60 * 1000);
    const subscriptions = await this.connection
      .collection('subscriptions')
      .find({ status: SubscriptionStatus.TRIALING, period: null, endsAt: { $gt: now, $lte: horizon } }, { projection: { platform: 1 } })
      .toArray();
    if (!subscriptions.length) return [];
    const platforms = await this.connection
      .collection('platforms')
      .find({ _id: { $in: subscriptions.map((row) => row.platform) }, deleted: { $ne: true } }, { projection: { owner: 1 } })
      .toArray();
    if (!platforms.length) return [];
    return this.contactModel
      .find({ owner, archived: false, mergedInto: null, user: { $in: platforms.map((row) => row.owner) } })
      .sort({ lastTouchAt: 1 })
      .limit(SECTION_MAX)
      .lean<ContactLean[]>();
  }
}
