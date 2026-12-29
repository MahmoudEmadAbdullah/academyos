import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  CRM_ATTRIBUTIONS,
  CRM_DEAL_KINDS,
  CRM_DEAL_STAGES,
  CRM_DEAL_STATUSES,
  CRM_LOST_REASONS,
  CrmAttribution,
  CrmDealKind,
  CrmDealStage,
  CrmDealStatus,
  CrmLostReason,
} from '@academyos/constants';

export type CrmDealDocument = HydratedDocument<CrmDeal>;

@Schema({ _id: false })
export class CrmStageMove {
  @Prop({ type: String, enum: CRM_DEAL_STAGES, required: true })
  stage: CrmDealStage;

  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  by: Types.ObjectId | null;
}
const CrmStageMoveSchema = SchemaFactory.createForClass(CrmStageMove);

@Schema({ timestamps: true, collection: 'crm_deals' })
export class CrmDeal {
  @Prop({ type: Types.ObjectId, ref: 'CrmContact', required: true })
  contact: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null })
  platform: Types.ObjectId | null;

  @Prop({ type: String, enum: CRM_DEAL_KINDS, required: true })
  kind: CrmDealKind;

  @Prop({ type: String, enum: CRM_DEAL_STAGES, default: 'new' })
  stage: CrmDealStage;

  @Prop({ type: Date, required: true })
  stageEnteredAt: Date;

  @Prop({ type: [CrmStageMoveSchema], default: [] })
  stageHistory: CrmStageMove[];

  @Prop({ type: String, enum: CRM_DEAL_STATUSES, default: 'open' })
  status: CrmDealStatus;

  @Prop({ type: String, default: null })
  targetPlan: string | null;

  @Prop({ type: Number, default: null, min: 0 })
  amountMinor: number | null;

  @Prop({ type: Date, default: null })
  expectedCloseAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  owner: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  closedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'MarketingConversion', default: null })
  wonConversion: Types.ObjectId | null;

  @Prop({ type: Number, default: null })
  wonAmountMinor: number | null;

  @Prop({ type: Date, default: null })
  reversedAt: Date | null;

  @Prop({ type: String, enum: [...CRM_ATTRIBUTIONS, null], default: null })
  attribution: CrmAttribution | null;

  @Prop({ type: String, enum: [...CRM_LOST_REASONS, null], default: null })
  lostReason: CrmLostReason | null;

  @Prop({ type: String, default: null })
  lostNote: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CrmDealSchema = SchemaFactory.createForClass(CrmDeal);
CrmDealSchema.index({ contact: 1, kind: 1 }, { unique: true, partialFilterExpression: { status: 'open' } });
CrmDealSchema.index({ wonConversion: 1 }, { unique: true, partialFilterExpression: { wonConversion: { $type: 'objectId' } } });
CrmDealSchema.index({ status: 1, stage: 1, owner: 1 });
CrmDealSchema.index({ owner: 1, status: 1, closedAt: -1 });
CrmDealSchema.index({ closedAt: -1 });
