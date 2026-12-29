import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PlatformStage } from '@academyos/enums';

export type PlatformStageTransitionDocument = PlatformStageTransition & Document;

@Schema({ timestamps: false, versionKey: false })
export class PlatformStageTransition {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, enum: [...Object.values(PlatformStage), null], default: null })
  from: PlatformStage | null;

  @Prop({ type: String, enum: PlatformStage, required: true })
  to: PlatformStage;

  @Prop({ required: true })
  stageVersion: number;

  @Prop({ type: Date, required: true })
  at: Date;
}

export const PlatformStageTransitionSchema = SchemaFactory.createForClass(PlatformStageTransition);

PlatformStageTransitionSchema.index({ platform: 1, at: -1 });
