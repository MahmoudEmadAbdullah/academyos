import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { SUPPORTED_LOCALES, type SupportedLocale } from 'src/shared/constants';
import { CommunityModeration, CommunityModerationSchema, CommunityRevision, CommunityRevisionSchema } from './shared.schema';
import {
  COMMUNITY_FEATURE_STATUSES,
  COMMUNITY_POST_KINDS,
  COMMUNITY_STATUSES,
  CommunityFeatureStatus,
  CommunityPostKind,
  CommunityStatus,
} from '@academyos/constants';

export type CommunityPostDocument = HydratedDocument<CommunityPost>;

@Schema({ _id: false })
export class CommunityPostCounts {
  @Prop({ type: Number, default: 0 }) answers: number;
  @Prop({ type: Number, default: 0 }) up: number;
  @Prop({ type: Number, default: 0 }) down: number;
  @Prop({ type: Number, default: 0 }) score: number;
  @Prop({ type: Number, default: 0 }) views: number;
  @Prop({ type: Number, default: 0 }) followers: number;
}
export const CommunityPostCountsSchema = SchemaFactory.createForClass(CommunityPostCounts);

@Schema({ timestamps: true, collection: 'community_posts' })
export class CommunityPost {
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) author: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityCategory', required: true }) category: Types.ObjectId;
  @Prop({ type: String, enum: COMMUNITY_POST_KINDS, required: true }) kind: CommunityPostKind;
  @Prop({ type: String, required: true }) title: string;
  @Prop({ type: String, required: true }) body: string;
  @Prop({ type: [String], default: [] }) tags: string[];
  @Prop({ type: String, enum: SUPPORTED_LOCALES, default: 'ar' }) locale: SupportedLocale;
  @Prop({ type: String, enum: COMMUNITY_STATUSES, default: 'pending' }) status: CommunityStatus;
  @Prop({ type: CommunityModerationSchema, default: () => ({}) }) moderation: CommunityModeration;
  @Prop({ type: CommunityRevisionSchema, default: null }) revision: CommunityRevision | null;
  @Prop({ type: Types.ObjectId, ref: 'CommunityAnswer', default: null }) acceptedAnswer: Types.ObjectId | null;
  @Prop({ type: String, enum: COMMUNITY_FEATURE_STATUSES, default: null }) featureStatus: CommunityFeatureStatus | null;
  @Prop({ type: Boolean, default: false }) pinned: boolean;
  @Prop({ type: Boolean, default: false }) locked: boolean;
  @Prop({ type: CommunityPostCountsSchema, default: () => ({}) }) counts: CommunityPostCounts;
  @Prop({ type: Number, default: 0 }) openReports: number;
  @Prop({ type: Number, default: 0 }) editCount: number;
  @Prop({ type: Date, default: null }) appealedAt: Date | null;
  @Prop({ type: Date, default: null }) publishedAt: Date | null;
  @Prop({ type: Date, default: null }) editedAt: Date | null;
  @Prop({ type: Date, default: () => new Date() }) lastActivityAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
export const CommunityPostSchema = SchemaFactory.createForClass(CommunityPost);
CommunityPostSchema.index({ status: 1, pinned: -1, lastActivityAt: -1 });
CommunityPostSchema.index({ status: 1, category: 1, pinned: -1, lastActivityAt: -1 });
CommunityPostSchema.index({ status: 1, 'counts.score': -1 });
CommunityPostSchema.index({ author: 1, createdAt: -1 });
CommunityPostSchema.index({ status: 1, 'moderation.queuedAt': 1 });
CommunityPostSchema.index({ 'revision.state': 1 }, { partialFilterExpression: { revision: { $type: 'object' } } });
CommunityPostSchema.index({ title: 'text', body: 'text' }, { weights: { title: 10, body: 2 }, default_language: 'none', name: 'community_post_text' });
