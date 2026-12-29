import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CommunityMemberFollowDocument = HydratedDocument<CommunityMemberFollow>;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'community_member_follows' })
export class CommunityMemberFollow {
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) follower: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) following: Types.ObjectId;
  createdAt?: Date;
}
export const CommunityMemberFollowSchema = SchemaFactory.createForClass(CommunityMemberFollow);
CommunityMemberFollowSchema.index({ follower: 1, following: 1 }, { unique: true });
CommunityMemberFollowSchema.index({ following: 1, createdAt: -1 });
CommunityMemberFollowSchema.index({ follower: 1, createdAt: -1 });
