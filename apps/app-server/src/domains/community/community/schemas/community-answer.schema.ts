import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CommunityModeration, CommunityModerationSchema, CommunityRevision, CommunityRevisionSchema } from './shared.schema';
import { COMMUNITY_STATUSES, CommunityStatus } from '@academyos/constants';

export type CommunityAnswerDocument = HydratedDocument<CommunityAnswer>;

@Schema({ _id: false })
export class CommunityAnswerCounts {
  @Prop({ type: Number, default: 0 }) up: number;
  @Prop({ type: Number, default: 0 }) down: number;
  @Prop({ type: Number, default: 0 }) score: number;
  @Prop({ type: Number, default: 0 }) comments: number;
}
export const CommunityAnswerCountsSchema = SchemaFactory.createForClass(CommunityAnswerCounts);

@Schema({ timestamps: true, collection: 'community_answers' })
export class CommunityAnswer {
  @Prop({ type: Types.ObjectId, ref: 'CommunityPost', required: true }) post: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) author: Types.ObjectId;
  @Prop({ type: String, required: true }) body: string;
  @Prop({ type: String, enum: COMMUNITY_STATUSES, default: 'pending' }) status: CommunityStatus;
  @Prop({ type: CommunityModerationSchema, default: () => ({}) }) moderation: CommunityModeration;
  @Prop({ type: CommunityRevisionSchema, default: null }) revision: CommunityRevision | null;
  @Prop({ type: Boolean, default: false }) official: boolean;
  @Prop({ type: CommunityAnswerCountsSchema, default: () => ({}) }) counts: CommunityAnswerCounts;
  @Prop({ type: Number, default: 0 }) openReports: number;
  @Prop({ type: Number, default: 0 }) editCount: number;
  @Prop({ type: Date, default: null }) appealedAt: Date | null;
  @Prop({ type: Date, default: null }) publishedAt: Date | null;
  @Prop({ type: Date, default: null }) editedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
export const CommunityAnswerSchema = SchemaFactory.createForClass(CommunityAnswer);
CommunityAnswerSchema.index({ post: 1, status: 1, official: -1, 'counts.score': -1, createdAt: 1 });
CommunityAnswerSchema.index({ author: 1, createdAt: -1 });
CommunityAnswerSchema.index({ status: 1, 'moderation.queuedAt': 1 });
