import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type StudentInviteDocument = StudentInvite & Document;

@Schema({ timestamps: true })
export class StudentInvite {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, required: true, lowercase: true, trim: true })
  email: string;

  @Prop({ type: Types.ObjectId, ref: 'StudentGroup', default: null })
  group: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  invitedBy: Types.ObjectId | null;

  @Prop({ type: Date, default: null })
  acceptedAt: Date | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const StudentInviteSchema = SchemaFactory.createForClass(StudentInvite);

StudentInviteSchema.index({ platform: 1, email: 1 }, { unique: true });
StudentInviteSchema.index({ platform: 1, acceptedAt: 1, createdAt: -1 });
