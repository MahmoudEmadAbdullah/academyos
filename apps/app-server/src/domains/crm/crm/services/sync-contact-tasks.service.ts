import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CrmContact, CrmContactDocument } from '../schemas/crm-contact.schema';
import { CrmTask, CrmTaskDocument } from '../schemas/crm-task.schema';

@Injectable()
export class SyncContactTasksService {
  constructor(
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
  ) {}

  async execute(contactId: Types.ObjectId): Promise<void> {
    const next = await this.taskModel.findOne({ contact: contactId, status: 'open' }).sort({ dueAt: 1 }).select('dueAt').lean();
    await this.contactModel.updateOne({ _id: contactId }, { $set: { nextTaskAt: next?.dueAt ?? null } });
  }
}
