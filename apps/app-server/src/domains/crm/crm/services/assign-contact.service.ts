import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CrmContact, CrmContactDocument } from '../schemas/crm-contact.schema';
import { CrmDeal, CrmDealDocument } from '../schemas/crm-deal.schema';
import { CrmRep, CrmRepDocument } from '../schemas/crm-rep.schema';
import { CrmTask, CrmTaskDocument } from '../schemas/crm-task.schema';
import { CrmErrorCode } from '@academyos/enums';

export interface AssignOptions {
  by: Types.ObjectId | null;
  reason: string;
  onlyIfUnowned?: boolean;
}

@Injectable()
export class AssignContactService {
  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmRep.name) private readonly repModel: Model<CrmRepDocument>,
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
    @InjectModel(CrmDeal.name) private readonly dealModel: Model<CrmDealDocument>,
  ) {}

  async assertRep(userId: string | Types.ObjectId): Promise<Types.ObjectId> {
    if (!Types.ObjectId.isValid(String(userId))) throw new BadRequestException({ code: CrmErrorCode.NOT_A_REP, message: 'يُرجى اختيار عضو في فريق المبيعات' });
    const id = new Types.ObjectId(String(userId));
    if (!(await this.repModel.exists({ user: id, active: true }))) {
      throw new BadRequestException({ code: CrmErrorCode.NOT_A_REP, message: 'هذا المشرف ليس عضوًا نشطًا في فريق المبيعات' });
    }
    return id;
  }

  async execute(contactId: Types.ObjectId, owner: Types.ObjectId | null, options: AssignOptions, now = new Date()): Promise<CrmContactDocument> {
    const current = await this.contactModel.findOne({ _id: contactId, mergedInto: null }).select('owner').lean();
    if (!current) throw new NotFoundException({ code: CrmErrorCode.CONTACT_NOT_FOUND, message: 'العميل غير موجود' });

    const from = current.owner ?? null;
    if (String(from) === String(owner)) {
      return (await this.contactModel.findById(contactId))!;
    }
    if (options.onlyIfUnowned && from) {
      throw new ConflictException({ code: CrmErrorCode.ALREADY_CLAIMED, message: 'استلم زميل آخر هذا العميل بالفعل' });
    }

    const updated = await this.contactModel.findOneAndUpdate(
      { _id: contactId, owner: from },
      {
        $set: { owner, assignedAt: owner ? now : null },
        $push: { history: { at: now, by: options.by, field: 'owner', from: from ? String(from) : null, to: owner ? String(owner) : null, reason: options.reason } },
      },
      { new: true },
    );
    if (!updated) throw new ConflictException({ code: CrmErrorCode.ALREADY_CLAIMED, message: 'تغيّر المسؤول عن هذا العميل للتو. يُرجى تحديث الصفحة.' });

    if (from && owner) {
      await Promise.all([
        this.taskModel.updateMany({ contact: contactId, status: 'open', assignee: from }, { $set: { assignee: owner } }),
        this.dealModel.updateMany({ contact: contactId, status: 'open', owner: from }, { $set: { owner } }),
      ]);
    } else if (owner) {
      await this.dealModel.updateMany({ contact: contactId, status: 'open', owner: null }, { $set: { owner } });
    }
    return updated;
  }
}
