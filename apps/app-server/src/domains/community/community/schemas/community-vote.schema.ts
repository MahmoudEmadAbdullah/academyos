import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CommunityVoteDocument = HydratedDocument<CommunityVote>;

@Schema({ timestamps: true, collection: 'community_votes' })
export class CommunityVote {
  @Prop({ type: Types.ObjectId, ref: 'CommunityMember', required: true }) member: Types.ObjectId;
  @Prop({ type: String, enum: ['post', 'answer'], required: true }) targetType: 'post' | 'answer';
  @Prop({ type: Types.ObjectId, required: true }) target: Types.ObjectId;
  @Prop({ type: Number, required: true }) value: 1 | -1;
  createdAt?: Date;
}
export const CommunityVoteSchema = SchemaFactory.createForClass(CommunityVote);
CommunityVoteSchema.index({ member: 1, targetType: 1, target: 1 }, { unique: true });
CommunityVoteSchema.index({ targetType: 1, target: 1 });
CommunityVoteSchema.index({ member: 1, createdAt: -1 });
