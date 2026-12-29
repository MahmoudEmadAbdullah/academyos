import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CommunityModeration, CommunityModerationSchema } from './shared.schema';
import { COMMUNITY_STATUSES, CommunityStatus } from '@academyos/constants';

export type CommunityCommentDocument = HydratedDocument<CommunityComment>;

@Schema({ timestamps: true, collection: 'community_comments' })
export class CommunityComment {
  @Prop({ type: Types.ObjectId, ref: 'CommunityAnswer', required: true }) answer: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityPost', required: true }) post: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) author: Types.ObjectId;
  @Prop({ type: String, required: true }) body: string;
  @Prop({ type: String, enum: COMMUNITY_STATUSES, default: 'pending' }) status: CommunityStatus;
  @Prop({ type: CommunityModerationSchema, default: () => ({}) }) moderation: CommunityModeration;
  @Prop({ type: Number, default: 0 }) openReports: number;
  @Prop({ type: Date, default: null }) appealedAt: Date | null;
  @Prop({ type: Date, default: null }) publishedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
export const CommunityCommentSchema = SchemaFactory.createForClass(CommunityComment);
CommunityCommentSchema.index({ answer: 1, status: 1, createdAt: 1 });
CommunityCommentSchema.index({ author: 1, createdAt: -1 });
CommunityCommentSchema.index({ status: 1, 'moderation.queuedAt': 1 });
