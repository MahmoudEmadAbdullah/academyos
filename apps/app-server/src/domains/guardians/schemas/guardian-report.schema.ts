import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import type { GuardianChildReport, PeriodSummary } from '../utils/guardian-report.util';
import { GuardianReportEmail } from '@academyos/enums';

export type GuardianReportDocument = GuardianReport & Document;

export interface GuardianReportChild extends GuardianChildReport {
  link: Types.ObjectId;
  student: Types.ObjectId;
  name: string;
  weekly?: PeriodSummary | null;
  monthly?: PeriodSummary | null;
}

@Schema({ timestamps: true })
export class GuardianReport {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: String, required: true })
  email: string;

  @Prop({ type: String, required: true })
  day: string;

  @Prop({ type: Date, required: true })
  from: Date;

  @Prop({ type: Date, required: true })
  to: Date;

  @Prop({ type: [Object], default: [] })
  children: GuardianReportChild[];

  @Prop({ type: String, enum: Object.values(GuardianReportEmail), default: GuardianReportEmail.PENDING })
  emailStatus: GuardianReportEmail;

  @Prop({ type: Date, default: null })
  emailClaimedAt: Date | null;

  @Prop({ type: Date, default: null })
  openedAt: Date | null;

  createdAt?: Date;
}

export const GuardianReportSchema = SchemaFactory.createForClass(GuardianReport);

GuardianReportSchema.index({ platform: 1, email: 1, day: 1 }, { unique: true });
GuardianReportSchema.index({ platform: 1, email: 1, to: -1 });
GuardianReportSchema.index({ platform: 1, createdAt: -1 });
