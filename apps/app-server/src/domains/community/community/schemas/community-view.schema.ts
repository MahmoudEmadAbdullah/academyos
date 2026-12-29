import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CommunityViewDocument = HydratedDocument<CommunityView>;

@Schema({ collection: 'community_views' })
export class CommunityView {
  @Prop({ type: Types.ObjectId, required: true }) member: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) post: Types.ObjectId;
  @Prop({ type: String, required: true }) day: string;
  @Prop({ type: Date, default: () => new Date(), expires: 2 * 24 * 60 * 60 }) at: Date;
}
export const CommunityViewSchema = SchemaFactory.createForClass(CommunityView);
CommunityViewSchema.index({ member: 1, post: 1, day: 1 }, { unique: true });
