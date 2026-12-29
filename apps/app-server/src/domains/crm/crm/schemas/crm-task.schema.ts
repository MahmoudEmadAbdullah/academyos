import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  CRM_TASK_KINDS,
  CRM_TASK_STATUSES,
  CrmTaskKind,
  CrmTaskStatus,
} from '@academyos/constants';

export type CrmTaskDocument = HydratedDocument<CrmTask>;

@Schema({ timestamps: true, collection: 'crm_tasks' })
export class CrmTask {
  @Prop({ type: Types.ObjectId, ref: 'CrmContact', required: true })
  contact: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CrmDeal', default: null })
  deal: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  assignee: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: String, enum: CRM_TASK_KINDS, required: true })
  kind: CrmTaskKind;

  @Prop({ type: String, default: '' })
  title: string;

  @Prop({ type: Date, required: true })
  dueAt: Date;

  @Prop({ type: String, enum: CRM_TASK_STATUSES, default: 'open' })
  status: CrmTaskStatus;

  @Prop({ type: Date, default: null })
  doneAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'CrmActivity', default: null })
  doneActivity: Types.ObjectId | null;

  createdAt?: Date;
}

export const CrmTaskSchema = SchemaFactory.createForClass(CrmTask);
CrmTaskSchema.index({ assignee: 1, status: 1, dueAt: 1 });
CrmTaskSchema.index({ contact: 1, status: 1, dueAt: 1 });
CrmTaskSchema.index({ deal: 1, status: 1 });
