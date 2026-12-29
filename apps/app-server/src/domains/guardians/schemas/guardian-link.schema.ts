import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { GuardianLinkSource, GuardianLinkStatus } from '@academyos/enums';

export type GuardianLinkDocument = GuardianLink & Document;

@Schema({ timestamps: true })
export class GuardianLink {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  student: Types.ObjectId;

  @Prop({ type: String, required: true, lowercase: true, trim: true })
  email: string;

  @Prop({ type: Types.ObjectId, ref: 'Account', default: null })
  account: Types.ObjectId | null;

  @Prop({ type: String, default: null })
  name: string | null;

  @Prop({ type: String, default: null })
  phone: string | null;

  @Prop({ type: String, enum: Object.values(GuardianLinkStatus), required: true })
  status: GuardianLinkStatus;

  @Prop({ type: String, enum: Object.values(GuardianLinkSource), required: true })
  source: GuardianLinkSource;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  decidedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  decidedAt: Date | null;

  @Prop({ type: String, default: null })
  reason: string | null;

  @Prop({ type: Boolean, default: false })
  reportEmailMuted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const GuardianLinkSchema = SchemaFactory.createForClass(GuardianLink);

GuardianLinkSchema.index(
  { platform: 1, student: 1, email: 1 },
  { unique: true, partialFilterExpression: { status: { $in: [GuardianLinkStatus.PENDING, GuardianLinkStatus.APPROVED] } } },
);
GuardianLinkSchema.index({ platform: 1, email: 1, status: 1 });
GuardianLinkSchema.index({ platform: 1, account: 1, status: 1 });
GuardianLinkSchema.index({ platform: 1, status: 1, createdAt: -1 });
