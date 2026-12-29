import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { SUPPORT_CHANNEL_KINDS, SupportChannelKind } from '@academyos/constants';

export type SupportChannelDocument = HydratedDocument<SupportChannel>;

@Schema({ timestamps: true, collection: 'support_channels' })
export class SupportChannel {
  @Prop({ type: String, enum: SUPPORT_CHANNEL_KINDS, required: true })
  kind: SupportChannelKind;

  @Prop({ type: { _id: false, ar: String, en: String }, default: null })
  label: { ar: string; en: string } | null;

  @Prop({ type: String, required: true })
  value: string;

  @Prop({ type: String, default: null })
  valueEn: string | null;

  @Prop({ type: Number, default: 0 })
  order: number;

  @Prop({ type: Boolean, default: true })
  active: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const SupportChannelSchema = SchemaFactory.createForClass(SupportChannel);
SupportChannelSchema.index({ active: 1, order: 1 });
