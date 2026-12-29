import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { NudgeKind } from '@academyos/enums';

export type StudentNudgeDocument = StudentNudge & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class StudentNudge {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(NudgeKind), required: true })
  kind: NudgeKind;

  @Prop({ type: Types.ObjectId, ref: 'Order', default: null })
  order: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  by: Types.ObjectId | null;

  createdAt?: Date;
}

export const StudentNudgeSchema = SchemaFactory.createForClass(StudentNudge);

StudentNudgeSchema.index({ platform: 1, kind: 1, platformAccount: 1, createdAt: -1 });
StudentNudgeSchema.index({ order: 1 }, { sparse: true });
