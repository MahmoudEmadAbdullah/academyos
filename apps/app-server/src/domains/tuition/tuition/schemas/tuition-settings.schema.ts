import { TUITION_ACCESS } from '@academyos/constants';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TuitionSessionAccess } from '@academyos/enums';

export type TuitionSettingsDocument = TuitionSettings & Document;

@Schema({ timestamps: true, collection: 'tuition_settings' })
export class TuitionSettings {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true, unique: true })
  platform: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  linkAccess: boolean;

  @Prop({ type: Number, default: TUITION_ACCESS.graceDays, min: 0, max: TUITION_ACCESS.maxGraceDays })
  graceDays: number;

  @Prop({ type: String, enum: Object.values(TuitionSessionAccess), default: TuitionSessionAccess.CLEAR })
  sessionAccess: TuitionSessionAccess;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  updatedBy: Types.ObjectId | null;
}

export const TuitionSettingsSchema = SchemaFactory.createForClass(TuitionSettings);
