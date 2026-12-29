import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { chatModel, llmClient } from '../runtime.config';
import {
  AssistantConversation,
  AssistantConversationDocument,
} from '../schemas/assistant-conversation.schema';
import {
  AssistantMessage,
  AssistantMessageDocument,
  AssistantToolCallLog,
} from '../schemas/assistant-message.schema';
import { AssistantMessageStatus } from '@academyos/enums';

const TITLE_FALLBACK_MAX_CHARS = 60;
const TITLE_MAX_CHARS = 50;

export interface AssistantTurnMeta {
  aiModel?: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  toolCalls?: AssistantToolCallLog[];
}

@Injectable()
export class ConversationPersistenceService {
  private readonly logger = new Logger(ConversationPersistenceService.name);

  constructor(
    @InjectModel(AssistantConversation.name)
    private readonly conversationModel: Model<AssistantConversationDocument>,
    @InjectModel(AssistantMessage.name)
    private readonly messageModel: Model<AssistantMessageDocument>,
  ) {}

  findOwned(
    id: string,
    platformId: string,
    userId: string,
  ): Promise<AssistantConversationDocument | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null);
    return this.conversationModel
      .findOne({
        _id: new Types.ObjectId(id),
        platform: new Types.ObjectId(platformId),
        user: new Types.ObjectId(userId),
        deleted: false,
      })
      .exec();
  }

  async resolveOrCreate(
    platformId: string,
    userId: string,
    conversationId: string | undefined,
  ): Promise<{ conversation: AssistantConversationDocument; isNew: boolean }> {
    if (conversationId) {
      const existing = await this.findOwned(conversationId, platformId, userId);
      if (!existing) throw new NotFoundException('المحادثة غير موجودة');
      return { conversation: existing, isNew: false };
    }

    const conversation = await this.conversationModel.create({
      platform: new Types.ObjectId(platformId),
      user: new Types.ObjectId(userId),
    });
    return { conversation, isNew: true };
  }

  async recordUserMessage(
    conversation: AssistantConversationDocument,
    content: string,
  ): Promise<string | null> {
    const conversationId = conversation._id as Types.ObjectId;
    const fallbackTitle = conversation.title
      ? null
      : content.trim().slice(0, TITLE_FALLBACK_MAX_CHARS);

    await this.messageModel.create({
      conversation: conversationId,
      role: 'user',
      content,
    });
    await this.conversationModel.updateOne(
      { _id: conversationId },
      {
        $inc: { messageCount: 1 },
        $set: {
          lastMessageAt: new Date(),
          ...(fallbackTitle ? { title: fallbackTitle } : {}),
        },
      },
    );
    if (fallbackTitle) conversation.title = fallbackTitle;
    return fallbackTitle;
  }

  async recordAssistantMessage(
    conversationId: Types.ObjectId | string,
    content: string,
    status: AssistantMessageStatus,
    meta: AssistantTurnMeta = {},
  ): Promise<void> {
    const id = new Types.ObjectId(String(conversationId));
    await this.messageModel.create({
      conversation: id,
      role: 'assistant',
      content,
      status,
      ...meta,
    });
    await this.conversationModel.updateOne(
      { _id: id },
      {
        $inc: {
          messageCount: 1,
          totalTokens: Math.max(0, Math.floor(meta.totalTokens ?? 0)),
        },
        $set: { lastMessageAt: new Date() },
      },
    );
  }

  generateTitleInBackground(
    conversationId: Types.ObjectId,
    fallbackTitle: string,
    userMessage: string,
    assistantMessage: string,
  ): void {
    void this.generateTitle(
      conversationId,
      fallbackTitle,
      userMessage,
      assistantMessage,
    ).catch((error: Error) => {
      this.logger.warn(
        `title generation failed for ${String(conversationId)}: ${error?.message}`,
      );
    });
  }

  private async generateTitle(
    conversationId: Types.ObjectId,
    fallbackTitle: string,
    userMessage: string,
    assistantMessage: string,
  ): Promise<void> {
    const res = await llmClient().chat.completions.create({
      model: chatModel(),
      messages: [
        {
          role: 'system',
          content: `اقترح عنوانًا عربيًا قصيرًا للمحادثة بناءً على أول سؤال وردّ. الحد الأقصى ${TITLE_MAX_CHARS} حرفًا. رجّع العنوان فقط بدون علامات تنصيص أو شرح.`,
        },
        {
          role: 'user',
          content: `سؤال المستخدم: ${userMessage}\n\nردّ المساعد: ${assistantMessage.slice(0, 600)}`,
        },
      ],
    });

    const title = (res.choices?.[0]?.message?.content ?? '')
      .trim()
      .replace(/^["'«»]+|["'«»]+$/g, '')
      .slice(0, TITLE_MAX_CHARS);
    if (!title || title === fallbackTitle) return;

    await this.conversationModel.updateOne(
      { _id: conversationId, title: fallbackTitle },
      { $set: { title } },
    );
  }
}
