import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AssistantConversationDocument = AssistantConversation & Document;

@Schema({ timestamps: true })
export class AssistantConversation {
  @Prop({ type: Types.ObjectId, ref: 'Platform', required: true })
  platform: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: String, default: '' })
  title: string;

  @Prop({ type: Date, default: () => new Date() })
  lastMessageAt: Date;

  @Prop({ type: Number, default: 0 })
  messageCount: number;

  @Prop({ type: Number, default: 0 })
  totalTokens: number;

  @Prop({ type: Boolean, default: false })
  deleted: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AssistantConversationSchema = SchemaFactory.createForClass(
  AssistantConversation,
);

AssistantConversationSchema.index({
  platform: 1,
  user: 1,
  deleted: 1,
  lastMessageAt: -1,
});
