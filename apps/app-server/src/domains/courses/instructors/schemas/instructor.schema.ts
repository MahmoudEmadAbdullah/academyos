import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type InstructorDocument = Instructor & Document;

@Schema({ timestamps: true })
export class Instructor {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  user: Types.ObjectId | null;

  @Prop({ required: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: String, default: null })
  title: string | null;

  @Prop({ type: String, default: null })
  bio: string | null;

  @Prop({ type: String, default: null })
  photo: string | null;

  @Prop({ type: [String], default: [] })
  subjects: string[];

  @Prop({ default: true })
  visible: boolean;

  @Prop({ type: Number, default: 0 })
  position: number;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const InstructorSchema = SchemaFactory.createForClass(Instructor);

InstructorSchema.plugin(scidPlugin, { type: ScidType.Instructor });

InstructorSchema.index({ platform: 1, slug: 1 }, { unique: true, partialFilterExpression: { deleted: false } });
InstructorSchema.index(
  { platform: 1, user: 1 },
  { unique: true, partialFilterExpression: { deleted: false, user: { $type: 'objectId' } } },
);
InstructorSchema.index({ platform: 1, deleted: 1, visible: 1, position: 1 });
