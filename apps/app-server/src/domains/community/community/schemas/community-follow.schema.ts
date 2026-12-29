import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CommunityFollowDocument = HydratedDocument<CommunityFollow>;

@Schema({ timestamps: true, collection: 'community_follows' })
export class CommunityFollow {
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) member: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'CommunityPost', required: true }) post: Types.ObjectId;
}
export const CommunityFollowSchema = SchemaFactory.createForClass(CommunityFollow);
CommunityFollowSchema.index({ member: 1, post: 1 }, { unique: true });
CommunityFollowSchema.index({ post: 1 });
