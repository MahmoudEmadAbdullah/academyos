import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CommunityModeration, CommunityModerationSchema } from './shared.schema';
import { COMMUNITY_LINK_KINDS, CommunityLinkKind } from '@academyos/constants';

export type CommunityMemberDocument = HydratedDocument<CommunityMember>;

@Schema({ _id: false })
export class CommunityMemberBan {
  @Prop({ type: Date, default: null }) until: Date | null;
  @Prop({ type: Boolean, default: false }) permanent: boolean;
  @Prop({ type: String, required: true }) reason: string;
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) by: Types.ObjectId | null;
  @Prop({ type: Date, default: () => new Date() }) at: Date;
}
export const CommunityMemberBanSchema = SchemaFactory.createForClass(CommunityMemberBan);

@Schema({ _id: false })
export class CommunityMemberStats {
  @Prop({ type: Number, default: 0 }) posts: number;
  @Prop({ type: Number, default: 0 }) answers: number;
  @Prop({ type: Number, default: 0 }) accepted: number;
}
export const CommunityMemberStatsSchema = SchemaFactory.createForClass(CommunityMemberStats);

@Schema({ _id: false })
export class CommunityProfileLink {
  @Prop({ type: String, enum: COMMUNITY_LINK_KINDS, required: true }) kind: CommunityLinkKind;
  @Prop({ type: String, required: true }) url: string;
}
export const CommunityProfileLinkSchema = SchemaFactory.createForClass(CommunityProfileLink);

@Schema({ _id: false })
export class CommunityProfileReview {
  @Prop({ type: String, default: null }) headline: string | null;
  @Prop({ type: String, default: null }) bio: string | null;
  @Prop({ type: [CommunityProfileLinkSchema], default: [] }) links: CommunityProfileLink[];
  @Prop({ type: String, enum: ['pending', 'review', 'rejected'], default: 'pending' }) state: 'pending' | 'review' | 'rejected';
  @Prop({ type: CommunityModerationSchema, default: () => ({}) }) moderation: CommunityModeration;
  @Prop({ type: Date, default: () => new Date() }) at: Date;
}
export const CommunityProfileReviewSchema = SchemaFactory.createForClass(CommunityProfileReview);

@Schema({ _id: false })
export class CommunityMemberCounts {
  @Prop({ type: Number, default: 0 }) followers: number;
  @Prop({ type: Number, default: 0 }) following: number;
}
export const CommunityMemberCountsSchema = SchemaFactory.createForClass(CommunityMemberCounts);

@Schema({ timestamps: true, collection: 'community_members' })
export class CommunityMember {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true }) user: Types.ObjectId;
  @Prop({ type: String, default: null }) displayName: string | null;
  @Prop({ type: Types.ObjectId, ref: 'Platform', default: null }) showcasePlatform: Types.ObjectId | null;
  @Prop({ type: CommunityMemberBanSchema, default: null }) ban: CommunityMemberBan | null;
  @Prop({ type: CommunityMemberStatsSchema, default: () => ({}) }) stats: CommunityMemberStats;
  @Prop({ type: String, default: null }) headline: string | null;
  @Prop({ type: String, default: null }) bio: string | null;
  @Prop({ type: [CommunityProfileLinkSchema], default: [] }) links: CommunityProfileLink[];
  @Prop({ type: CommunityProfileReviewSchema, default: null }) profileReview: CommunityProfileReview | null;
  @Prop({ type: CommunityMemberCountsSchema, default: () => ({}) }) counts: CommunityMemberCounts;
  createdAt?: Date;
  updatedAt?: Date;
}
export const CommunityMemberSchema = SchemaFactory.createForClass(CommunityMember);
CommunityMemberSchema.index({ 'ban.at': -1 }, { partialFilterExpression: { ban: { $type: 'object' } } });
CommunityMemberSchema.index({ 'profileReview.state': 1 }, { partialFilterExpression: { profileReview: { $type: 'object' } } });
