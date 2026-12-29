import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AttendanceSource, AttendanceStatus } from '@academyos/enums';

export type AttendanceRecordDocument = AttendanceRecord & Document;

@Schema({ _id: false })
export class AttendanceEdit {
  @Prop({ type: Date, required: true })
  at: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  by: Types.ObjectId;

  @Prop({ type: String, default: null })
  from: AttendanceStatus | null;

  @Prop({ type: String, required: true })
  to: AttendanceStatus;

  @Prop({ type: String, required: true })
  reason: string;
}
const AttendanceEditSchema = SchemaFactory.createForClass(AttendanceEdit);

@Schema({ timestamps: true })
export class AttendanceRecord {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'ClassSession', required: true })
  session: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(AttendanceStatus), required: true })
  status: AttendanceStatus;

  @Prop({ type: Number, default: 0 })
  lateMinutes: number;

  @Prop({ type: Date, default: null })
  checkedInAt: Date | null;

  @Prop({ type: String, enum: Object.values(AttendanceSource), required: true })
  source: AttendanceSource;

  @Prop({ type: [AttendanceEditSchema], default: [] })
  edits: AttendanceEdit[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const AttendanceRecordSchema = SchemaFactory.createForClass(AttendanceRecord);

AttendanceRecordSchema.index({ session: 1, platformAccount: 1 }, { unique: true });
AttendanceRecordSchema.index({ platform: 1, session: 1 });
AttendanceRecordSchema.index({ platform: 1, platformAccount: 1, createdAt: -1 });
