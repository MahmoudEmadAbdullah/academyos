import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PlatformStage } from '@academyos/enums';

export type PlatformHealthDocument = PlatformHealth & Document;

@Schema({ timestamps: false, versionKey: false })
export class PlatformHealth {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: PlatformStage, required: true })
  stage: PlatformStage;

  @Prop({ required: true })
  stageVersion: number;

  @Prop({ type: Date, required: true })
  since: Date;

  @Prop({ type: Date, required: true })
  evaluatedAt: Date;
}

export const PlatformHealthSchema = SchemaFactory.createForClass(PlatformHealth);

PlatformHealthSchema.index({ platform: 1 }, { unique: true });
PlatformHealthSchema.index({ stage: 1, since: 1 });
