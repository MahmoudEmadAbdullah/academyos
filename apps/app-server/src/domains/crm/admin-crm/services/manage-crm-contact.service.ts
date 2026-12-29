import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CRM_PROBLEM_MAX, CRM_SLA_MINUTES } from 'src/shared/constants';
import { CrmActivity, CrmActivityDocument } from '../../crm/schemas/crm-activity.schema';
import { CrmContact, CrmContactDocument } from '../../crm/schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../../crm/schemas/crm-deal.schema';
import { CrmInbound, CrmInboundDocument } from '../../crm/schemas/crm-inbound.schema';
import { CrmRep, CrmRepDocument } from '../../crm/schemas/crm-rep.schema';
import { CrmTask, CrmTaskDocument } from '../../crm/schemas/crm-task.schema';
import { AssignContactService, RouteContactService, SyncContactTasksService } from '../../crm/services';
import { normalizeCrmEmail, normalizeCrmName, normalizeCrmPhone, slaDueAt } from '../../crm/utils/crm.util';
import { assertCanWrite, type CrmActor } from '../utils/crm-actor.util';
import { FindCrmContactService } from './find-crm-contact.service';
import { CUSTOMER_SEGMENTS, STUDENT_BANDS } from '@academyos/constants';
import { CrmErrorCode } from '@academyos/enums';

export interface CreateCrmContactInput {
  name: string;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
}

export interface UpdateCrmContactInput {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
  segment?: string | null;
  students?: string | null;
  problem?: string | null;
  decisionMaker?: boolean | null;
}

const NOTES_MAX = 2000;

@Injectable()
export class ManageCrmContactService {
  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmActivity.name) private readonly activityModel: Model<CrmActivityDocument>,
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
    @InjectModel(CrmInbound.name) private readonly inboundModel: Model<CrmInboundDocument>,
    @InjectModel(CrmRep.name) private readonly repModel: Model<CrmRepDocument>,
    private readonly findCrmContactService: FindCrmContactService,
    private readonly assignContactService: AssignContactService,
    private readonly routeContactService: RouteContactService,
    private readonly syncContactTasksService: SyncContactTasksService,
  ) {}

  async create(actor: CrmActor, input: CreateCrmContactInput, now = new Date()): Promise<CrmContactDocument> {
    const name = normalizeCrmName(input.name);
    if (!name) throw new BadRequestException('اسم العميل مطلوب');
    const phone = this.phone(input.phone);
    const email = this.email(input.email);
    if (!phone && !email) throw new BadRequestException('يُرجى إدخال رقم هاتف أو بريد إلكتروني للتواصل');
    await this.assertUnique(actor, phone, email, null);

    const isRep = !!(await this.repModel.exists({ user: actor.id, active: true }));
    const owner = isRep ? actor.id : await this.routeContactService.execute();
    try {
      return await this.contactModel.create({
        name,
        phone,
        email,
        source: 'manual',
        notes: String(input.notes ?? '').trim().slice(0, NOTES_MAX),
        owner,
        assignedAt: owner ? now : null,
        slaDueAt: slaDueAt(now, CRM_SLA_MINUTES.manual),
        history: [{ at: now, by: actor.id, field: 'created', from: null, to: owner ? String(owner) : null, reason: isRep ? 'أضافه المندوب' : 'إدخال يدوي' }],
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException({ code: CrmErrorCode.CONTACT_EXISTS, message: 'يوجد عميل بنفس الهاتف أو البريد' });
      throw error;
    }
  }

  async update(actor: CrmActor, id: string, input: UpdateCrmContactInput, now = new Date()): Promise<void> {
    const contact = await this.findCrmContactService.visible(actor, id);
    assertCanWrite(actor, contact.owner);

    const set: Record<string, unknown> = {};
    const changes: { field: string; from: string | null; to: string | null }[] = [];
    if (input.name !== undefined && input.name !== null) {
      const name = normalizeCrmName(input.name);
      if (!name) throw new BadRequestException('اسم العميل مطلوب');
      set.name = name;
    }
    if (!contact.user && (input.phone !== undefined || input.email !== undefined)) {
      const phone = input.phone !== undefined ? this.phone(input.phone) : (contact.phone ?? null);
      const email = input.email !== undefined ? this.email(input.email) : (contact.email ?? null);
      if (!phone && !email) throw new BadRequestException('يُرجى إدخال رقم هاتف أو بريد إلكتروني للتواصل');
      await this.assertUnique(actor, phone, email, contact._id);
      set.phone = phone;
      set.email = email;
    }
    if (input.notes !== undefined && input.notes !== null) set.notes = String(input.notes).trim().slice(0, NOTES_MAX);
    if (input.segment !== undefined) {
      if (input.segment !== null && !(CUSTOMER_SEGMENTS as readonly string[]).includes(input.segment)) throw new BadRequestException('نوع العميل غير معروف');
      set['qualification.segment'] = input.segment;
      changes.push({ field: 'qualification.segment', from: contact.qualification?.segment ?? null, to: input.segment });
    }
    if (input.students !== undefined) {
      if (input.students !== null && !(STUDENT_BANDS as readonly string[]).includes(input.students)) throw new BadRequestException('عدد الطلاب غير معروف');
      set['qualification.students'] = input.students;
    }
    if (input.problem !== undefined) set['qualification.problem'] = input.problem ? String(input.problem).trim().slice(0, CRM_PROBLEM_MAX) : null;
    if (input.decisionMaker !== undefined) set['qualification.decisionMaker'] = input.decisionMaker;
    if (!Object.keys(set).length) return;

    try {
      await this.contactModel.updateOne(
        { _id: contact._id },
        { $set: set, ...(changes.length ? { $push: { history: { $each: changes.map((change) => ({ ...change, at: now, by: actor.id, reason: null })) } } } : {}) },
      );
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException({ code: CrmErrorCode.CONTACT_EXISTS, message: 'يوجد عميل بنفس الهاتف أو البريد' });
      throw error;
    }
  }

  async setArchived(actor: CrmActor, id: string, archived: boolean, now = new Date()): Promise<void> {
    const contact = await this.findCrmContactService.visible(actor, id);
    if (contact.archived === archived) return;
    if (!archived) await this.assertUnique(actor, contact.phone ?? null, contact.email ?? null, contact._id);
    await this.contactModel.updateOne(
      { _id: contact._id },
      { $set: { archived }, $push: { history: { at: now, by: actor.id, field: 'archived', from: String(!archived), to: String(archived), reason: null } } },
    );
    if (archived) {
      await this.taskModel.updateMany({ contact: contact._id, status: 'open' }, { $set: { status: 'cancelled', doneAt: now } });
      await this.syncContactTasksService.execute(contact._id);
    }
  }

  async merge(actor: CrmActor, sourceId: string, targetId: string, now = new Date()): Promise<void> {
    if (sourceId === targetId) throw new BadRequestException('لا يمكن دمج العميل مع نفسه');
    const [source, target] = await Promise.all([this.findCrmContactService.visible(actor, sourceId), this.findCrmContactService.visible(actor, targetId)]);
    if (source.user && target.user) throw new BadRequestException('لكلٍّ من العميلين حساب مستقل — لا يمكن دمج حسابين');

    const openTarget = new Set((await this.dealModel.find({ contact: target._id, status: 'open' }).select('kind').lean()).map((deal) => deal.kind));
    const clashing = await this.dealModel.find({ contact: source._id, status: 'open', kind: { $in: [...openTarget] } }).select('_id').lean();
    if (clashing.length) {
      await this.dealModel.updateMany(
        { _id: { $in: clashing.map((deal) => deal._id) } },
        { $set: { status: 'lost', lostReason: 'bad_data', lostNote: 'دُمج العميل في عميل آخر', closedAt: now } },
      );
    }

    await this.contactModel.updateOne(
      { _id: source._id },
      {
        $set: { mergedInto: target._id, archived: true, user: null },
        $push: { history: { at: now, by: actor.id, field: 'merged', from: null, to: String(target._id), reason: null } },
      },
    );
    await Promise.all([
      this.activityModel.updateMany({ contact: source._id }, { $set: { contact: target._id } }),
      this.taskModel.updateMany({ contact: source._id }, { $set: { contact: target._id } }),
      this.dealModel.updateMany({ contact: source._id }, { $set: { contact: target._id } }),
      this.inboundModel.updateMany({ contact: source._id }, { $set: { contact: target._id } }),
    ]);

    const fill: Record<string, unknown> = {};
    if (!target.user && source.user) fill.user = source.user;
    if (!target.phone && source.phone) fill.phone = source.phone;
    if (!target.email && source.email) fill.email = source.email;
    if (!target.firstTouchAt && source.firstTouchAt) fill.firstTouchAt = source.firstTouchAt;
    const latest = (a?: Date | null, b?: Date | null) => (a && b ? (a > b ? a : b) : (a ?? b ?? null));
    fill.lastTouchAt = latest(target.lastTouchAt, source.lastTouchAt);
    fill.lastReachedAt = latest(target.lastReachedAt, source.lastReachedAt);
    if (!target.waitingSince && source.waitingSince) {
      fill.waitingSince = source.waitingSince;
      fill.waitingDueAt = source.waitingDueAt;
    }
    await this.contactModel.updateOne(
      { _id: target._id },
      { $set: fill, $push: { history: { at: now, by: actor.id, field: 'merged', from: String(source._id), to: null, reason: source.name } } },
    );
    if (!target.owner && source.owner) await this.assignContactService.execute(target._id, source.owner, { by: actor.id, reason: 'دمج' }, now);
    await this.syncContactTasksService.execute(target._id);
  }

  private phone(raw: string | null | undefined): string | null {
    if (raw === undefined || raw === null || !String(raw).trim()) return null;
    const phone = normalizeCrmPhone(raw);
    if (!phone) throw new BadRequestException('رقم الهاتف غير صالح');
    return phone;
  }

  private email(raw: string | null | undefined): string | null {
    if (raw === undefined || raw === null || !String(raw).trim()) return null;
    const email = normalizeCrmEmail(raw);
    if (!email) throw new BadRequestException('البريد الإلكتروني غير صالح');
    return email;
  }

  private async assertUnique(actor: CrmActor, phone: string | null, email: string | null, except: Types.ObjectId | null): Promise<void> {
    const or: Record<string, string>[] = [];
    if (phone) or.push({ phone });
    if (email) or.push({ email });
    if (!or.length) return;
    const existing = await this.contactModel
      .findOne({ $or: or, mergedInto: null, archived: false, ...(except ? { _id: { $ne: except } } : {}) })
      .select('owner')
      .lean();
    if (!existing) return;
    const visible = actor.all || !existing.owner || existing.owner.equals(actor.id);
    throw new ConflictException({
      code: CrmErrorCode.CONTACT_EXISTS,
      message: 'يوجد عميل بنفس الهاتف أو البريد',
      details: visible ? { contactId: String(existing._id) } : undefined,
    });
  }
}
