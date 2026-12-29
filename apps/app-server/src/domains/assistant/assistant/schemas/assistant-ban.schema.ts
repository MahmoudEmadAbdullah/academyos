import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AtlasBanKind } from '@academyos/enums';

export type AssistantBanDocument = AssistantBan & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class AssistantBan {
  @Prop({ type: String, enum: Object.values(AtlasBanKind), required: true })
  kind: AtlasBanKind;

  @Prop({ type: Types.ObjectId, required: true })
  target: Types.ObjectId;

  @Prop({ type: String, required: true })
  reason: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  bannedBy: Types.ObjectId;

  createdAt?: Date;
}

export const AssistantBanSchema = SchemaFactory.createForClass(AssistantBan);

AssistantBanSchema.index({ kind: 1, target: 1 }, { unique: true });
