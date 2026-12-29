import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type CourseSectionDocument = CourseSection & Document;

@Schema({ timestamps: true })
export class CourseSection {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  course: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CourseSection', default: null })
  parent: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: Number, default: 0 })
  position: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CourseSectionSchema = SchemaFactory.createForClass(CourseSection);

CourseSectionSchema.plugin(scidPlugin, { type: ScidType.CourseSection });
CourseSectionSchema.index({ course: 1, deleted: 1, parent: 1, position: 1 });
