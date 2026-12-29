import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { CommunityText, CommunityTextSchema } from './shared.schema';

export type CommunityTagDocument = HydratedDocument<CommunityTag>;

@Schema({ timestamps: true, collection: 'community_tags' })
export class CommunityTag {
  @Prop({ type: String, required: true, unique: true }) key: string;
  @Prop({ type: CommunityTextSchema, required: true }) name: CommunityText;
  @Prop({ type: Number, default: 0 }) order: number;
  @Prop({ type: Boolean, default: false }) hidden: boolean;
  createdAt?: Date;
}
export const CommunityTagSchema = SchemaFactory.createForClass(CommunityTag);
