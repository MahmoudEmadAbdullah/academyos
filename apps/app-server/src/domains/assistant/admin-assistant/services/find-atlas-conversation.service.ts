import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AssistantConversation, AssistantConversationDocument } from '../../assistant/schemas/assistant-conversation.schema';
import { AssistantMessage, AssistantMessageDocument } from '../../assistant/schemas/assistant-message.schema';
import { atlasPricing, estimateCost } from '../utils/atlas-cost.util';
import { AtlasConversationRow } from './find-atlas-conversations-page.service';
import { AssistantMessageStatus } from '@academyos/enums';

export interface AtlasMessageRow {
  _id: string;
  role: 'user' | 'assistant';
  content: string;
  status: AssistantMessageStatus | null;
  aiModel: string | null;
  totalTokens: number | null;
  costUsd: number | null;
  toolCalls: { name: string; durationMs: number | null; ok: boolean; error: string | null }[];
  createdAt: Date | null;
}

export interface AtlasConversationDetail {
  conversation: AtlasConversationRow;
  messages: AtlasMessageRow[];
  truncated: boolean;
}

const MAX_MESSAGES = 200;

@Injectable()
export class FindAtlasConversationService {
  constructor(
    @InjectModel(AssistantConversation.name) private readonly model: Model<AssistantConversationDocument>,
    @InjectModel(AssistantMessage.name) private readonly messageModel: Model<AssistantMessageDocument>,
  ) {}

  async execute(id: string): Promise<AtlasConversationDetail> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('المحادثة غير موجودة');
    const conversation = await this.model.findById(id).lean();
    if (!conversation) throw new NotFoundException('المحادثة غير موجودة');

    const latest = await this.messageModel
      .find({ conversation: conversation._id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(MAX_MESSAGES + 1)
      .lean();
    const truncated = latest.length > MAX_MESSAGES;
    const rows = latest.slice(0, MAX_MESSAGES).reverse();

    const pricing = atlasPricing();
    const messages: AtlasMessageRow[] = rows.map((row) => ({
      _id: String(row._id),
      role: row.role,
      content: row.content ?? '',
      status: row.role === 'assistant' ? (row.status ?? AssistantMessageStatus.COMPLETE) : null,
      aiModel: row.aiModel ?? null,
      totalTokens: row.totalTokens ?? null,
      costUsd: row.role === 'assistant' ? estimateCost(row.promptTokens ?? 0, row.completionTokens ?? 0, pricing) : null,
      toolCalls: (row.toolCalls ?? []).map((call) => ({
        name: String(call.name ?? ''),
        durationMs: typeof call.durationMs === 'number' ? call.durationMs : null,
        ok: call.ok !== false,
        error: call.error ? String(call.error).slice(0, 300) : null,
      })),
      createdAt: row.createdAt ?? null,
    }));

    const [total] = pricing
      ? await this.messageModel.aggregate<{ prompt: number; completion: number }>([
          { $match: { conversation: conversation._id } },
          { $group: { _id: null, prompt: { $sum: { $ifNull: ['$promptTokens', 0] } }, completion: { $sum: { $ifNull: ['$completionTokens', 0] } } } },
        ])
      : [];

    return {
      conversation: {
        _id: String(conversation._id),
        platform: String(conversation.platform),
        user: String(conversation.user),
        title: conversation.title ?? '',
        messageCount: conversation.messageCount ?? 0,
        totalTokens: conversation.totalTokens ?? 0,
        costUsd: estimateCost(total?.prompt ?? 0, total?.completion ?? 0, pricing),
        lastMessageAt: conversation.lastMessageAt,
        createdAt: conversation.createdAt ?? null,
        deleted: Boolean(conversation.deleted),
      },
      messages,
      truncated,
    };
  }
}
