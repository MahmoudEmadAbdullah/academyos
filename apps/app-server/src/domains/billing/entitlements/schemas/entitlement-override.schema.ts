import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { EntitlementValue } from 'src/shared/constants';

export type EntitlementOverrideDocument = EntitlementOverride & Document;

@Schema({ timestamps: true })
export class EntitlementOverride {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, required: true })
  key: string;

  @Prop({ type: Object, required: true })
  value: EntitlementValue;

  @Prop({ type: String, default: '' })
  reason: string;

  @Prop({ type: Date, default: null })
  expiresAt: Date | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  admin: Types.ObjectId | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const EntitlementOverrideSchema = SchemaFactory.createForClass(EntitlementOverride);

EntitlementOverrideSchema.index({ platform: 1, key: 1 }, { unique: true });
