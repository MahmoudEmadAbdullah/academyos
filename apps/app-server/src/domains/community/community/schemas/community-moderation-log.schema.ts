import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { COMMUNITY_REASON_CODES, CommunityReasonCode } from '@academyos/constants';

export type CommunityModerationLogDocument = HydratedDocument<CommunityModerationLog>;

export const COMMUNITY_LOG_ACTIONS = [
  'approve',
  'reject',
  'review',
  'hide',
  'restore',
  'auto_hide',
  'appeal',
  'revision_approve',
  'revision_reject',
  'revision_review',
  'pin',
  'unpin',
  'lock',
  'unlock',
  'move',
  'feature_status',
  'official',
  'unofficial',
  'ban',
  'unban',
  'auto_ban',
  'profile_submit',
  'profile_approve',
  'profile_reject',
  'profile_review',
] as const;
export type CommunityLogAction = (typeof COMMUNITY_LOG_ACTIONS)[number];

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'community_moderation_logs' })
export class CommunityModerationLog {
  @Prop({ type: String, enum: ['post', 'answer', 'comment', 'member'], required: true }) targetType: 'post' | 'answer' | 'comment' | 'member';
  @Prop({ type: Types.ObjectId, required: true }) target: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) member: Types.ObjectId;
  @Prop({ type: String, enum: COMMUNITY_LOG_ACTIONS, required: true }) action: CommunityLogAction;
  @Prop({ type: String, enum: ['ai', 'admin', 'system'], required: true }) by: 'ai' | 'admin' | 'system';
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) admin: Types.ObjectId | null;
  @Prop({ type: String, enum: COMMUNITY_REASON_CODES, default: null }) reasonCode: CommunityReasonCode | null;
  @Prop({ type: String, default: null }) note: string | null;
  createdAt?: Date;
}
export const CommunityModerationLogSchema = SchemaFactory.createForClass(CommunityModerationLog);
CommunityModerationLogSchema.index({ targetType: 1, target: 1, createdAt: -1 });
CommunityModerationLogSchema.index({ member: 1, action: 1, createdAt: -1 });
CommunityModerationLogSchema.index({ by: 1, createdAt: -1 });
