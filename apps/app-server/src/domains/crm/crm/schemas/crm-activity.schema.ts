import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  CRM_ACTIVITY_KINDS,
  CRM_ACTIVITY_OUTCOMES,
  CrmActivityKind,
  CrmActivityOutcome,
} from '@academyos/constants';

export type CrmActivityDocument = HydratedDocument<CrmActivity>;

@Schema({ _id: false })
export class CrmActivityEdit {
  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: String, default: '' })
  body: string;
}
const CrmActivityEditSchema = SchemaFactory.createForClass(CrmActivityEdit);

@Schema({ timestamps: true, collection: 'crm_activities' })
export class CrmActivity {
  @Prop({ type: Types.ObjectId, ref: 'CrmContact', required: true })
  contact: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CrmDeal', default: null })
  deal: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  actor: Types.ObjectId;

  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: String, enum: CRM_ACTIVITY_KINDS, required: true })
  kind: CrmActivityKind;

  @Prop({ type: String, enum: [...CRM_ACTIVITY_OUTCOMES, null], default: null })
  outcome: CrmActivityOutcome | null;

  @Prop({ type: String, default: '' })
  body: string;

  @Prop({ type: [CrmActivityEditSchema], default: [] })
  edits: CrmActivityEdit[];

  createdAt?: Date;
}

export const CrmActivitySchema = SchemaFactory.createForClass(CrmActivity);
CrmActivitySchema.index({ contact: 1, at: -1 });
CrmActivitySchema.index({ actor: 1, at: -1 });
CrmActivitySchema.index({ at: -1 });
