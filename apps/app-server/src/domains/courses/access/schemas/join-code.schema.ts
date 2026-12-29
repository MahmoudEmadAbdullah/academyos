import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type JoinCodeDocument = JoinCode & Document;

@Schema({ timestamps: true })
export class JoinCode {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', required: true })
  group: Types.ObjectId;

  @Prop({ required: true, uppercase: true, trim: true })
  code: string;

  @Prop({ type: Number, required: true })
  maxUses: number;

  @Prop({ type: Number, default: 0 })
  uses: number;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ default: false })
  disabled: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const JoinCodeSchema = SchemaFactory.createForClass(JoinCode);

JoinCodeSchema.plugin(scidPlugin, { type: ScidType.JoinCode });
JoinCodeSchema.index({ platform: 1, code: 1 }, { unique: true });
JoinCodeSchema.index({ platform: 1, group: 1 });
