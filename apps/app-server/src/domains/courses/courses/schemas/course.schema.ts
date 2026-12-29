import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';
import { CourseAccess, CourseStatus } from '@academyos/enums';

export type CourseDocument = Course & Document;

@Schema({ timestamps: true })
export class Course {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ type: String, default: null })
  description: string | null;

  @Prop({ type: String, default: null })
  cover: string | null;

  @Prop({ type: String, enum: Object.values(CourseStatus), default: CourseStatus.DRAFT })
  status: CourseStatus;

  @Prop({ type: String, enum: [...Object.values(CourseAccess), null], default: null })
  access: CourseAccess | null;

  @Prop({ default: false })
  certificate: boolean;

  @Prop({ type: Number, default: 0 })
  position: number;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;

  @Prop({ type: Number, default: 0 })
  reviewsCount: number;

  @Prop({ type: Number, default: null })
  averageRating: number | null;

  @Prop({ type: [Number], default: [] })
  ratingBreakdown: number[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Instructor' }], default: [] })
  instructors: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'CourseCategory' }], default: [] })
  categories: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CourseSchema = SchemaFactory.createForClass(Course);

CourseSchema.plugin(scidPlugin, { type: ScidType.Course });

CourseSchema.index(
  { platform: 1, slug: 1 },
  { unique: true, partialFilterExpression: { deleted: false } },
);
CourseSchema.index({ platform: 1, deleted: 1, status: 1, position: 1 });
CourseSchema.index({ platform: 1, instructors: 1, deleted: 1, status: 1 });
CourseSchema.index({ platform: 1, categories: 1, deleted: 1, status: 1 });
