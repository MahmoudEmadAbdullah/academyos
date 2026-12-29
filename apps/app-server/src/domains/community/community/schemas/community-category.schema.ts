import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { CommunityText, CommunityTextSchema } from './shared.schema';
import { COMMUNITY_POST_KINDS, CommunityPostKind } from '@academyos/constants';

export type CommunityCategoryDocument = HydratedDocument<CommunityCategory>;

@Schema({ timestamps: true, collection: 'community_categories' })
export class CommunityCategory {
  @Prop({ type: String, required: true, unique: true }) key: string;
  @Prop({ type: CommunityTextSchema, required: true }) name: CommunityText;
  @Prop({ type: CommunityTextSchema, required: true }) description: CommunityText;
  @Prop({ type: String, enum: COMMUNITY_POST_KINDS, required: true }) kind: CommunityPostKind;
  @Prop({ type: Boolean, default: false }) staffOnly: boolean;
  @Prop({ type: Boolean, default: false }) openToInactive: boolean;
  @Prop({ type: Number, default: 0 }) order: number;
  @Prop({ type: Boolean, default: false }) hidden: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export const CommunityCategorySchema = SchemaFactory.createForClass(CommunityCategory);
CommunityCategorySchema.index({ hidden: 1, order: 1 });
