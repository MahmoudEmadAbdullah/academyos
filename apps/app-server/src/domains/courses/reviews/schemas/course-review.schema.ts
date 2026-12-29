import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { CourseReviewStatus } from '@academyos/enums';

export type CourseReviewDocument = CourseReview & Document;

@Schema({ timestamps: true })
export class CourseReview {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  course: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ type: String, default: '' })
  comment: string;

  @Prop({ type: String, enum: Object.values(CourseReviewStatus), default: CourseReviewStatus.PENDING })
  status: CourseReviewStatus;

  @Prop({ type: Boolean, default: false })
  completed: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  moderatedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  moderatedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CourseReviewSchema = SchemaFactory.createForClass(CourseReview);

CourseReviewSchema.index({ course: 1, platformAccount: 1 }, { unique: true });
CourseReviewSchema.index({ platform: 1, course: 1, status: 1, createdAt: -1 });
CourseReviewSchema.index({ platform: 1, status: 1, createdAt: -1 });
