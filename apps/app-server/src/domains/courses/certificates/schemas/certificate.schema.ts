import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CertificateDocument = Certificate & Document;

@Schema({ timestamps: true })
export class Certificate {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  course: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PlatformAccount', required: true })
  platformAccount: Types.ObjectId;

  @Prop({ required: true, uppercase: true, trim: true })
  code: string;

  @Prop({ required: true, trim: true })
  studentNameAr: string;

  @Prop({ required: true, trim: true })
  studentNameEn: string;

  @Prop({ required: true, trim: true })
  courseTitle: string;

  @Prop({ type: Date, default: Date.now })
  issuedAt: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CertificateSchema = SchemaFactory.createForClass(Certificate);

CertificateSchema.index({ platformAccount: 1, course: 1 }, { unique: true });
CertificateSchema.index({ code: 1 }, { unique: true });
CertificateSchema.index({ platform: 1, issuedAt: -1 });
