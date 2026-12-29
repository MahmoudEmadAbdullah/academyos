import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CRM_TASK_TITLE_MAX } from 'src/shared/constants';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { CrmTask, CrmTaskDocument } from '../../crm/schemas/crm-task.schema';
import { SyncContactTasksService } from '../../crm/services';
import { assertCanWrite, type CrmActor } from '../utils/crm-actor.util';
import { FindCrmContactService } from './find-crm-contact.service';
import { CRM_TASK_KINDS, CrmTaskKind } from '@academyos/constants';
import { CrmErrorCode } from '@academyos/enums';

export interface NextTaskInput {
  kind: string;
  dueAt: Date;
  title?: string | null;
  dealId?: string | null;
}

export interface CreateTaskInput extends NextTaskInput {
  contactId: string;
}

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const PAST_GRACE_MS = 10 * 60 * 1000;

@Injectable()
export class CrmTasksService {
  constructor(
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    private readonly findCrmContactService: FindCrmContactService,
    private readonly syncContactTasksService: SyncContactTasksService,
  ) {}

  validate(input: NextTaskInput, now: Date): { kind: CrmTaskKind; dueAt: Date; title: string } {
    if (!(CRM_TASK_KINDS as readonly string[]).includes(input.kind)) throw new BadRequestException('نوع المهمّة غير معروف');
    const dueAt = new Date(input.dueAt);
    if (Number.isNaN(dueAt.getTime())) throw new BadRequestException('موعد المهمّة غير صالح');
    if (dueAt.getTime() < now.getTime() - PAST_GRACE_MS) throw new BadRequestException('لا يمكن جدولة مهمّة في الماضي');
    if (dueAt.getTime() > now.getTime() + YEAR_MS) throw new BadRequestException('موعد المهمّة بعيد جدًّا (سنة بحدٍّ أقصى)');
    return { kind: input.kind as CrmTaskKind, dueAt, title: String(input.title ?? '').trim().slice(0, CRM_TASK_TITLE_MAX) };
  }

  async create(actor: CrmActor, input: CreateTaskInput, now = new Date()): Promise<CrmTaskDocument> {
    const { kind, dueAt, title } = this.validate(input, now);
    const contact = await this.findCrmContactService.visible(actor, input.contactId);
    assertCanWrite(actor, contact.owner);
    let deal: Types.ObjectId | null = null;
    if (input.dealId) {
      const row = Types.ObjectId.isValid(input.dealId) ? await this.dealModel.exists({ _id: new Types.ObjectId(input.dealId), contact: contact._id }) : null;
      if (!row) throw new NotFoundException('الصفقة غير موجودة');
      deal = row._id;
    }
    const task = await this.taskModel.create({
      contact: contact._id,
      deal,
      assignee: contact.owner ?? actor.id,
      createdBy: actor.id,
      kind,
      title,
      dueAt,
    });
    await this.syncContactTasksService.execute(contact._id);
    return task;
  }

  async complete(actor: CrmActor, id: string, activity: Types.ObjectId | null, now = new Date(), options: { skipNextStepCheck?: boolean } = {}): Promise<void> {
    const task = await this.openTask(actor, id);
    if (!options.skipNextStepCheck) await this.assertNextStep(task.contact, id, false);
    await this.taskModel.updateOne({ _id: task._id, status: 'open' }, { $set: { status: 'done', doneAt: now, doneActivity: activity } });
    await this.syncContactTasksService.execute(task.contact);
  }

  async reschedule(actor: CrmActor, id: string, dueAt: Date, now = new Date()): Promise<void> {
    const task = await this.openTask(actor, id);
    const valid = this.validate({ kind: task.kind, dueAt }, now);
    await this.taskModel.updateOne({ _id: task._id, status: 'open' }, { $set: { dueAt: valid.dueAt } });
    await this.syncContactTasksService.execute(task.contact);
  }

  async cancel(actor: CrmActor, id: string, now = new Date()): Promise<void> {
    const task = await this.openTask(actor, id);
    await this.assertNextStep(task.contact, id, false);
    await this.taskModel.updateOne({ _id: task._id, status: 'open' }, { $set: { status: 'cancelled', doneAt: now } });
    await this.syncContactTasksService.execute(task.contact);
  }

  async assertNextStep(contact: Types.ObjectId | string, closingTaskId: string, hasNext: boolean): Promise<void> {
    if (hasNext) return;
    const contactId = new Types.ObjectId(String(contact));
    const [openDeal, others] = await Promise.all([
      this.dealModel.exists({ contact: contactId, status: 'open' }),
      this.taskModel.countDocuments({ contact: contactId, status: 'open', _id: { $ne: Types.ObjectId.isValid(closingTaskId) ? new Types.ObjectId(closingTaskId) : null } }),
    ]);
    if (openDeal && !others) {
      throw new BadRequestException({ code: CrmErrorCode.NEXT_STEP_REQUIRED, message: 'للعميل صفقة مفتوحة — يُرجى تحديد الخطوة التالية أو إغلاق الصفقة' });
    }
  }

  private async openTask(actor: CrmActor, id: string): Promise<CrmTaskDocument> {
    const task = Types.ObjectId.isValid(id) ? await this.taskModel.findOne({ _id: new Types.ObjectId(id), status: 'open' }) : null;
    if (!task) throw new NotFoundException('المهمّة غير موجودة أو انتهت');
    await this.findCrmContactService.visible(actor, String(task.contact));
    if (!actor.team && !task.assignee.equals(actor.id)) throw new ForbiddenException('هذه المهمّة مسندة إلى زميل');
    return task;
  }
}
