import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { scidPlugin } from 'src/shared/database/scid.plugin';

export type StudentGroupDocument = StudentGroup & Document;

@Schema({ timestamps: true })
export class StudentGroup {
  scid: string;

  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: String, default: null })
  color: string | null;

  @Prop({ default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const StudentGroupSchema = SchemaFactory.createForClass(StudentGroup);

StudentGroupSchema.plugin(scidPlugin, { type: ScidType.StudentGroup });
StudentGroupSchema.index(
  { platform: 1, name: 1 },
  { unique: true, partialFilterExpression: { deleted: false } },
);
