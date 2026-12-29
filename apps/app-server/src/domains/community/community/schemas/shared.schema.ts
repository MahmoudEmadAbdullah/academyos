import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { COMMUNITY_REASON_CODES, CommunityReasonCode } from '@academyos/constants';

@Schema({ _id: false })
export class CommunityText {
  @Prop({ type: String, required: true }) ar: string;
  @Prop({ type: String, required: true }) en: string;
}
export const CommunityTextSchema = SchemaFactory.createForClass(CommunityText);

@Schema({ _id: false })
export class CommunityModeration {
  @Prop({ type: String, enum: ['ai', 'admin', 'system'], default: null }) by: 'ai' | 'admin' | 'system' | null;
  @Prop({ type: String, enum: ['approve', 'reject', 'review'], default: null }) verdict: 'approve' | 'reject' | 'review' | null;
  @Prop({ type: String, enum: COMMUNITY_REASON_CODES, default: null }) reasonCode: CommunityReasonCode | null;
  @Prop({ type: Number, default: null }) score: number | null;
  @Prop({ type: String, default: null }) note: string | null;
  @Prop({ type: Date, default: null }) at: Date | null;
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) admin: Types.ObjectId | null;
  @Prop({ type: Number, default: 0 }) attempts: number;
  @Prop({ type: Date, default: null }) queuedAt: Date | null;
}
export const CommunityModerationSchema = SchemaFactory.createForClass(CommunityModeration);

@Schema({ _id: false })
export class CommunityRevision {
  @Prop({ type: String, default: null }) title: string | null;
  @Prop({ type: String, required: true }) body: string;
  @Prop({ type: [String], default: undefined }) tags?: string[];
  @Prop({ type: String, enum: ['pending', 'review', 'rejected'], default: 'pending' }) state: 'pending' | 'review' | 'rejected';
  @Prop({ type: CommunityModerationSchema, default: () => ({}) }) moderation: CommunityModeration;
  @Prop({ type: Date, default: () => new Date() }) at: Date;
}
export const CommunityRevisionSchema = SchemaFactory.createForClass(CommunityRevision);
