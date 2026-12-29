import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { SharingReason } from '@academyos/enums';

export type SharingAlertDocument = SharingAlert & Document;

@Schema({ timestamps: true })
export class SharingAlert {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: String, required: true })
  day: string;

  @Prop({ type: [String], enum: Object.values(SharingReason), default: [] })
  reasons: SharingReason[];

  @Prop({ type: [String], default: [] })
  cities: string[];

  @Prop({ type: Number, default: 0 })
  devices: number;

  @Prop({ type: Date, default: null })
  dismissedAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  dismissedBy: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const SharingAlertSchema = SchemaFactory.createForClass(SharingAlert);

SharingAlertSchema.index({ platformAccount: 1, day: 1 }, { unique: true });
SharingAlertSchema.index({ platform: 1, dismissedAt: 1, updatedAt: -1 });
