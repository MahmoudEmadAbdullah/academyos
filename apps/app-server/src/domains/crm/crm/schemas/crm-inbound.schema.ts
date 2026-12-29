import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CRM_SALES_REQUEST_TOPICS, type CrmSalesRequestTopic } from 'src/shared/constants';
import { CRM_INBOUND_KINDS, CrmInboundKind } from '@academyos/constants';

export type CrmInboundDocument = HydratedDocument<CrmInbound>;

@Schema({ timestamps: true, collection: 'crm_inbounds' })
export class CrmInbound {
  @Prop({ type: Types.ObjectId, ref: 'CrmContact', required: true })
  contact: Types.ObjectId;

  @Prop({ type: String, enum: CRM_INBOUND_KINDS, required: true })
  kind: CrmInboundKind;

  @Prop({ type: String, required: true, unique: true })
  ref: string;

  @Prop({ type: String, enum: [...CRM_SALES_REQUEST_TOPICS, null], default: null })
  topic: CrmSalesRequestTopic | null;

  @Prop({ type: Types.ObjectId, ref: 'ContactMessage', default: null })
  contactMessage: Types.ObjectId | null;

  @Prop({ type: Date, required: true })
  at: Date;

  createdAt?: Date;
}

export const CrmInboundSchema = SchemaFactory.createForClass(CrmInbound);
CrmInboundSchema.index({ contact: 1, at: -1 });
