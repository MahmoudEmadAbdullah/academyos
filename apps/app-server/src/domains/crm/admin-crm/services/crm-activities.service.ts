import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CRM_ACTIVITY_BODY_MAX, CRM_ACTIVITY_EDIT_WINDOW_MS, CRM_OUTREACH_KINDS, CRM_REACHED_OUTCOMES } from 'src/shared/constants';
import { CrmActivity, CrmActivityDocument } from '../../crm/schemas/crm-activity.schema';
import { CrmContact, CrmContactDocument } from '../../crm/schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { AssignContactService } from '../../crm/services';
import { assertCanWrite, type CrmActor } from '../utils/crm-actor.util';
import { CrmTasksService, type NextTaskInput } from './crm-tasks.service';
import { FindCrmContactService } from './find-crm-contact.service';
import {
  CRM_ACTIVITY_KINDS,
  CRM_ACTIVITY_OUTCOMES,
  CrmActivityKind,
  CrmActivityOutcome,
} from '@academyos/constants';
import { CrmErrorCode } from '@academyos/enums';

export interface LogActivityInput {
  contactId: string;
  kind: string;
  outcome?: string | null;
  body?: string | null;
  dealId?: string | null;
  completeTaskId?: string | null;
  nextTask?: NextTaskInput | null;
}

@Injectable()
export class CrmActivitiesService {
  constructor(
    @InjectModel(CrmActivity.name) private readonly activityModel: Model<CrmActivityDocument>,
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    private readonly findCrmContactService: FindCrmContactService,
    private readonly assignContactService: AssignContactService,
    private readonly crmTasksService: CrmTasksService,
  ) {}

  async log(actor: CrmActor, input: LogActivityInput, now = new Date()): Promise<CrmActivityDocument> {
    const kind = this.kind(input.kind);
    const outcome = this.outcome(kind, input.outcome);
    const body = String(input.body ?? '').trim().slice(0, CRM_ACTIVITY_BODY_MAX);
    if (kind === 'note' && !body) throw new BadRequestException('نصّ الملاحظة مطلوب');

    const contact = await this.findCrmContactService.visible(actor, input.contactId);
    assertCanWrite(actor, contact.owner);
    const deal = input.dealId ? await this.deal(contact._id, input.dealId) : null;

    if (input.completeTaskId) await this.crmTasksService.assertNextStep(contact._id, input.completeTaskId, !!input.nextTask);
    const nextTask = input.nextTask ? this.crmTasksService.validate(input.nextTask, now) : null;

    if (!contact.owner && kind !== 'note') {
      try {
        await this.assignContactService.assertRep(actor.id);
        await this.assignContactService.execute(contact._id, actor.id, { by: actor.id, reason: 'استلام بالتواصل', onlyIfUnowned: true }, now);
      } catch (error) {
        if ((error as { response?: { code?: string } }).response?.code === CrmErrorCode.ALREADY_CLAIMED) throw error;
      }
    }

    const activity = await this.activityModel.create({ contact: contact._id, deal: deal?._id ?? null, actor: actor.id, at: now, kind, outcome, body });

    if ((CRM_OUTREACH_KINDS as readonly string[]).includes(kind)) {
      const reached = !!outcome && (CRM_REACHED_OUTCOMES as readonly string[]).includes(outcome);
      await this.contactModel.updateOne(
        { _id: contact._id },
        { $set: { lastTouchAt: now, waitingSince: null, waitingDueAt: null, ...(reached ? { lastReachedAt: now } : {}) } },
      );
      await this.contactModel.updateOne({ _id: contact._id, firstTouchAt: null }, { $set: { firstTouchAt: now } });
    }

    if (input.completeTaskId) await this.crmTasksService.complete(actor, input.completeTaskId, activity._id, now, { skipNextStepCheck: true });
    if (nextTask) await this.crmTasksService.create(actor, { ...input.nextTask!, contactId: String(contact._id), dealId: deal ? String(deal._id) : (input.nextTask!.dealId ?? null) }, now);
    return activity;
  }

  async edit(actor: CrmActor, id: string, body: string, now = new Date()): Promise<void> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('النشاط غير موجود');
    const activity = await this.activityModel.findById(id);
    if (!activity) throw new NotFoundException('النشاط غير موجود');
    await this.findCrmContactService.visible(actor, String(activity.contact));
    if (!activity.actor.equals(actor.id)) throw new ForbiddenException('لا يمكن تعديل نشاط سجّله زميل');
    if (now.getTime() - activity.at.getTime() > CRM_ACTIVITY_EDIT_WINDOW_MS) {
      throw new ForbiddenException({ code: CrmErrorCode.EDIT_WINDOW, message: 'انتهت مهلة التعديل (يوم واحد من التسجيل)' });
    }
    const text = String(body ?? '').trim().slice(0, CRM_ACTIVITY_BODY_MAX);
    if (text === activity.body) return;
    if (activity.kind === 'note' && !text) throw new BadRequestException('نصّ الملاحظة مطلوب');
    await this.activityModel.updateOne({ _id: activity._id }, { $set: { body: text }, $push: { edits: { at: now, body: activity.body } } });
  }

  private kind(raw: string): CrmActivityKind {
    if (!(CRM_ACTIVITY_KINDS as readonly string[]).includes(raw)) throw new BadRequestException('نوع التواصل غير معروف');
    return raw as CrmActivityKind;
  }

  private outcome(kind: CrmActivityKind, raw: string | null | undefined): CrmActivityOutcome | null {
    if (kind === 'note') return null;
    if (!raw || !(CRM_ACTIVITY_OUTCOMES as readonly string[]).includes(raw)) throw new BadRequestException('يُرجى اختيار نتيجة التواصل');
    return raw as CrmActivityOutcome;
  }

  private async deal(contact: Types.ObjectId, id: string): Promise<CrmDealDocument> {
    const deal = Types.ObjectId.isValid(id) ? await this.dealModel.findOne({ _id: new Types.ObjectId(id), contact }) : null;
    if (!deal) throw new NotFoundException('الصفقة غير موجودة');
    return deal;
  }
}
