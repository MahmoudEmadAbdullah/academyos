import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CRM_LOST_NOTE_MAX, CRM_PROBLEM_MAX, CRM_STAGE_PROBABILITY } from 'src/shared/constants';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { CrmTask, CrmTaskDocument } from '../../crm/schemas/crm-task.schema';
import { SyncContactTasksService } from '../../crm/services';
import { stageBlocker } from '../../crm/utils/crm.util';
import { assertCanWrite, type CrmActor } from '../utils/crm-actor.util';
import { CrmTasksService, type NextTaskInput } from './crm-tasks.service';
import { presentDeal, type CrmDealView } from './crm-views';
import { FindCrmContactService } from './find-crm-contact.service';
import { PresentCrmContactsService } from './present-crm-contacts.service';
import {
  CRM_DEAL_KINDS,
  CRM_DEAL_STAGES,
  CRM_LOST_REASONS,
  CrmDealKind,
  CrmDealStage,
  CrmLostReason,
} from '@academyos/constants';
import { CourseStatus, CrmErrorCode } from '@academyos/enums';

export interface SaveDealInput {
  targetPlan?: string | null;
  amountMinor?: number | null;
  expectedCloseAt?: Date | null;
  platformId?: string | null;
}

export interface CreateDealInput extends SaveDealInput {
  contactId: string;
  kind: string;
  nextTask?: NextTaskInput | null;
}

export interface CrmPipelineColumn {
  stage: CrmDealStage;
  probability: number;
  count: number;
  amountMinor: number;
  weightedMinor: number;
  deals: (CrmDealView & { contactName: string; stale: boolean })[];
}

const COLUMN_MAX = 60;
const AMOUNT_MAX = 100_000_000;
const STALE_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class CrmDealsService {
  constructor(
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly findCrmContactService: FindCrmContactService,
    private readonly crmTasksService: CrmTasksService,
    private readonly syncContactTasksService: SyncContactTasksService,
    private readonly presentCrmContactsService: PresentCrmContactsService,
  ) {}

  async create(actor: CrmActor, input: CreateDealInput, now = new Date()): Promise<CrmDealDocument> {
    if (!(CRM_DEAL_KINDS as readonly string[]).includes(input.kind)) throw new BadRequestException('نوع الصفقة غير معروف');
    const contact = await this.findCrmContactService.visible(actor, input.contactId);
    assertCanWrite(actor, contact.owner);
    const fields = await this.fields(input, contact.user ?? null);

    const hasTask = await this.taskModel.exists({ contact: contact._id, status: 'open' });
    if (!hasTask && !input.nextTask) {
      throw new BadRequestException({ code: CrmErrorCode.NEXT_STEP_REQUIRED, message: 'يُرجى تحديد الخطوة التالية مع الصفقة' });
    }
    const nextTask = input.nextTask ? this.crmTasksService.validate(input.nextTask, now) : null;

    let deal: CrmDealDocument;
    try {
      deal = await this.dealModel.create({
        contact: contact._id,
        kind: input.kind as CrmDealKind,
        stage: 'new',
        stageEnteredAt: now,
        stageHistory: [{ stage: 'new', at: now, by: actor.id }],
        owner: contact.owner ?? actor.id,
        createdBy: actor.id,
        ...fields,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException({ code: CrmErrorCode.DEAL_OPEN_EXISTS, message: 'للعميل صفقة مفتوحة من النوع نفسه' });
      }
      throw error;
    }
    if (nextTask) await this.crmTasksService.create(actor, { ...input.nextTask!, contactId: String(contact._id), dealId: String(deal._id) }, now);
    return deal;
  }

  async update(actor: CrmActor, id: string, input: SaveDealInput): Promise<void> {
    const { deal, contact } = await this.openDeal(actor, id);
    const fields = await this.fields(input, contact.user ?? null);
    if (Object.keys(fields).length) await this.dealModel.updateOne({ _id: deal._id, status: 'open' }, { $set: fields });
  }

  async move(actor: CrmActor, id: string, stage: string, now = new Date()): Promise<void> {
    if (!(CRM_DEAL_STAGES as readonly string[]).includes(stage)) throw new BadRequestException('المرحلة غير معروفة');
    const { deal, contact } = await this.openDeal(actor, id);
    if (deal.stage === stage) return;

    const forward = CRM_DEAL_STAGES.indexOf(stage as CrmDealStage) > CRM_DEAL_STAGES.indexOf(deal.stage);
    if (forward) {
      const q = contact.qualification ?? {};
      const blocker = stageBlocker(
        stage as CrmDealStage,
        {
          reached: !!contact.lastReachedAt,
          qualified: !!q.segment && !!q.students && !!q.problem,
          hasPublishedCourse: await this.hasPublishedCourse(deal.platform, contact.user ?? null),
          hasTargetPlan: !!deal.targetPlan,
          amountMinor: deal.amountMinor ?? null,
          expectedCloseAt: deal.expectedCloseAt ?? null,
        },
        now,
      );
      if (blocker) throw new BadRequestException({ code: CrmErrorCode.STAGE_REQUIREMENT, message: blocker });
    }
    const result = await this.dealModel.updateOne(
      { _id: deal._id, status: 'open', stage: deal.stage },
      { $set: { stage, stageEnteredAt: now }, $push: { stageHistory: { stage, at: now, by: actor.id } } },
    );
    if (!result.modifiedCount) throw new ConflictException('تغيّرت مرحلة الصفقة للتو. يُرجى تحديث الصفحة.');
  }

  async lose(actor: CrmActor, id: string, reason: string, note: string | null, now = new Date()): Promise<void> {
    if (!(CRM_LOST_REASONS as readonly string[]).includes(reason)) throw new BadRequestException('يُرجى اختيار سبب الخسارة');
    const { deal } = await this.openDeal(actor, id);
    const result = await this.dealModel.updateOne(
      { _id: deal._id, status: 'open' },
      { $set: { status: 'lost', lostReason: reason as CrmLostReason, lostNote: note ? String(note).trim().slice(0, CRM_LOST_NOTE_MAX) : null, closedAt: now } },
    );
    if (!result.modifiedCount) throw new ConflictException('أُغلقت الصفقة للتو');
    await this.taskModel.updateMany({ deal: deal._id, status: 'open' }, { $set: { status: 'cancelled', doneAt: now } });
    await this.syncContactTasksService.execute(deal.contact);
  }

  async pipeline(actor: CrmActor, input: { owner?: string | null; kind?: string | null }, now = new Date()): Promise<CrmPipelineColumn[]> {
    const filter: Record<string, unknown> = { status: 'open' };
    if (!actor.all) filter.owner = actor.id;
    else if (input.owner === 'none') filter.owner = null;
    else if (input.owner && Types.ObjectId.isValid(input.owner)) filter.owner = new Types.ObjectId(input.owner);
    if (input.kind && (CRM_DEAL_KINDS as readonly string[]).includes(input.kind)) filter.kind = input.kind;

    const [totals, deals] = await Promise.all([
      this.dealModel.aggregate<{ _id: CrmDealStage; count: number; amount: number }>([
        { $match: filter },
        { $group: { _id: '$stage', count: { $sum: 1 }, amount: { $sum: { $ifNull: ['$amountMinor', 0] } } } },
      ]),
      Promise.all(
        CRM_DEAL_STAGES.map((stage) =>
          this.dealModel.find({ ...filter, stage }).sort({ expectedCloseAt: 1, stageEnteredAt: 1 }).limit(COLUMN_MAX).lean(),
        ),
      ),
    ]);
    const flat = deals.flat();
    const [names, contacts] = await Promise.all([
      this.presentCrmContactsService.names(flat.map((deal) => deal.owner).filter((owner): owner is Types.ObjectId => !!owner)),
      this.connection.model('CrmContact').find({ _id: { $in: flat.map((deal) => deal.contact) } }).select('name lastTouchAt').lean<{ _id: Types.ObjectId; name: string; lastTouchAt: Date | null }[]>(),
    ]);
    const contactBy = new Map(contacts.map((contact) => [String(contact._id), contact]));
    const totalBy = new Map(totals.map((row) => [row._id, row]));

    return CRM_DEAL_STAGES.map((stage, index) => {
      const total = totalBy.get(stage);
      const amount = total?.amount ?? 0;
      return {
        stage,
        probability: CRM_STAGE_PROBABILITY[stage],
        count: total?.count ?? 0,
        amountMinor: amount,
        weightedMinor: Math.round(amount * CRM_STAGE_PROBABILITY[stage]),
        deals: deals[index].map((deal) => {
          const contact = contactBy.get(String(deal.contact));
          const last = contact?.lastTouchAt ?? deal.stageEnteredAt;
          return { ...presentDeal(deal, names, actor), contactName: contact?.name ?? '', stale: now.getTime() - last.getTime() > STALE_MS };
        }),
      };
    });
  }

  private async openDeal(actor: CrmActor, id: string) {
    const deal = Types.ObjectId.isValid(id) ? await this.dealModel.findOne({ _id: new Types.ObjectId(id) }).lean() : null;
    if (!deal) throw new NotFoundException('الصفقة غير موجودة');
    const contact = await this.findCrmContactService.visible(actor, String(deal.contact));
    assertCanWrite(actor, contact.owner);
    if (deal.status !== 'open') throw new BadRequestException('الصفقة مغلقة');
    return { deal, contact };
  }

  private async fields(input: SaveDealInput, user: Types.ObjectId | null): Promise<Record<string, unknown>> {
    const set: Record<string, unknown> = {};
    if (input.targetPlan !== undefined) {
      if (input.targetPlan) {
        const key = String(input.targetPlan).trim().toLowerCase().slice(0, CRM_PROBLEM_MAX);
        if (!(await this.connection.model('Plan').collection.findOne({ key, deleted: false, kind: { $ne: 'trial' } }, { projection: { _id: 1 } }))) {
          throw new BadRequestException('الباقة غير موجودة');
        }
        set.targetPlan = key;
      } else set.targetPlan = null;
    }
    if (input.amountMinor !== undefined) {
      if (input.amountMinor !== null && (!Number.isInteger(input.amountMinor) || input.amountMinor < 0 || input.amountMinor > AMOUNT_MAX)) {
        throw new BadRequestException('قيمة الصفقة غير صالحة');
      }
      set.amountMinor = input.amountMinor;
    }
    if (input.expectedCloseAt !== undefined) {
      const at = input.expectedCloseAt ? new Date(input.expectedCloseAt) : null;
      if (at && Number.isNaN(at.getTime())) throw new BadRequestException('موعد الإغلاق غير صالح');
      set.expectedCloseAt = at;
    }
    if (input.platformId !== undefined) {
      if (input.platformId) {
        const owned =
          user && Types.ObjectId.isValid(input.platformId)
            ? await this.connection.collection('platforms').findOne({ _id: new Types.ObjectId(input.platformId), owner: user, deleted: { $ne: true } }, { projection: { _id: 1 } })
            : null;
        if (!owned) throw new BadRequestException('المنصّة ليست ملكًا لهذا العميل');
        set.platform = owned._id;
      } else set.platform = null;
    }
    return set;
  }

  private async hasPublishedCourse(platform: Types.ObjectId | null, user: Types.ObjectId | null): Promise<boolean> {
    let platforms: Types.ObjectId[] = platform ? [platform] : [];
    if (!platform && user) {
      platforms = (await this.connection.collection('platforms').find({ owner: user, deleted: { $ne: true } }, { projection: { _id: 1 } }).toArray()).map(
        (row) => row._id as Types.ObjectId,
      );
    }
    if (!platforms.length) return false;
    return !!(await this.connection.model('Course').collection.findOne({ platform: { $in: platforms }, status: CourseStatus.PUBLISHED, deleted: false }, { projection: { _id: 1 } }));
  }
}
