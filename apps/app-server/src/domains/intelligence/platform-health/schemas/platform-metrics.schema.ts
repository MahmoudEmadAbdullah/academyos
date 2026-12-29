import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PlatformMetricsDocument = PlatformMetrics & Document;

@Schema({ timestamps: false, versionKey: false })
export class PlatformMetrics {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ default: 0 })
  coursesPublished: number;

  @Prop({ default: 0 })
  studentsTotal: number;

  @Prop({ default: 0 })
  enrollmentsTotal: number;

  @Prop({ default: 0 })
  enrollments30: number;

  @Prop({ default: 0 })
  enrollmentsPrev30: number;

  @Prop({ default: 0 })
  enrollments90: number;

  @Prop({ default: 0 })
  revenue30Minor: number;

  @Prop({ default: 0 })
  lessonsCompleted30: number;

  @Prop({ default: 0 })
  activity30: number;

  @Prop({ default: 0 })
  activeLearners30: number;

  @Prop({ default: 0 })
  visits30: number;

  @Prop({ default: 0 })
  ageDays: number;

  @Prop({ type: Date, required: true })
  calculatedAt: Date;
}

export const PlatformMetricsSchema = SchemaFactory.createForClass(PlatformMetrics);

PlatformMetricsSchema.index({ platform: 1 }, { unique: true });
