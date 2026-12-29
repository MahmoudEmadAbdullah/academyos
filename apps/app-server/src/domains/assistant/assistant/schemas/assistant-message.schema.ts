import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AssistantMessageStatus } from '@academyos/enums';

export type AssistantMessageDocument = AssistantMessage & Document;

export type AssistantMessageRole = 'user' | 'assistant';

export interface AssistantToolCallLog {
  name: string;
  args?: unknown;
  durationMs?: number;
  ok?: boolean;
  error?: string;
}

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class AssistantMessage {
  @Prop({ type: Types.ObjectId, ref: 'AssistantConversation', required: true })
  conversation: Types.ObjectId;

  @Prop({ type: String, enum: ['user', 'assistant'], required: true })
  role: AssistantMessageRole;

  @Prop({ type: String, default: '' })
  content: string;

  @Prop({ type: String, enum: Object.values(AssistantMessageStatus) })
  status?: AssistantMessageStatus;

  @Prop({ type: String })
  aiModel?: string;

  @Prop({ type: Number })
  promptTokens?: number;

  @Prop({ type: Number })
  completionTokens?: number;

  @Prop({ type: Number })
  totalTokens?: number;

  @Prop({ type: [Object], default: undefined })
  toolCalls?: AssistantToolCallLog[];

  createdAt?: Date;
}

export const AssistantMessageSchema =
  SchemaFactory.createForClass(AssistantMessage);

AssistantMessageSchema.index({ conversation: 1, createdAt: 1 });
AssistantMessageSchema.index({ createdAt: 1 });
