import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import {
  COMMUNITY_REPORT_REASONS,
  COMMUNITY_TARGET_TYPES,
  CommunityReportReason,
  CommunityTargetType,
} from '@academyos/constants';

export type CommunityReportDocument = HydratedDocument<CommunityReport>;

@Schema({ timestamps: true, collection: 'community_reports' })
export class CommunityReport {
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) reporter: Types.ObjectId;
  @Prop({ type: String, enum: COMMUNITY_TARGET_TYPES, required: true }) targetType: CommunityTargetType;
  @Prop({ type: Types.ObjectId, required: true }) target: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityPost', required: true }) post: Types.ObjectId;
  @Prop({ type: String, enum: COMMUNITY_REPORT_REASONS, required: true }) reason: CommunityReportReason;
  @Prop({ type: String, default: null }) note: string | null;
  @Prop({ type: Boolean, default: true }) counts: boolean;
  @Prop({ type: String, enum: ['open', 'actioned', 'dismissed'], default: 'open' }) status: 'open' | 'actioned' | 'dismissed';
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) handledBy: Types.ObjectId | null;
  @Prop({ type: Date, default: null }) handledAt: Date | null;
  createdAt?: Date;
}
export const CommunityReportSchema = SchemaFactory.createForClass(CommunityReport);
CommunityReportSchema.index({ reporter: 1, targetType: 1, target: 1 }, { unique: true });
CommunityReportSchema.index({ targetType: 1, target: 1, status: 1 });
CommunityReportSchema.index({ reporter: 1, createdAt: -1 });
