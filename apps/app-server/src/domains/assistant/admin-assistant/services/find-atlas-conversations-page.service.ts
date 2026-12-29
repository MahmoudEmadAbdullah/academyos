import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { AssistantConversation, AssistantConversationDocument } from '../../assistant/schemas/assistant-conversation.schema';
import { AssistantMessage, AssistantMessageDocument } from '../../assistant/schemas/assistant-message.schema';
import { atlasPricing, estimateCost } from '../utils/atlas-cost.util';
import { ATLAS_CONVERSATION_STATES } from '@academyos/constants';

export type AtlasConversationState = (typeof ATLAS_CONVERSATION_STATES)[number];

export interface FindAtlasConversationsInput {
  platforms?: string[] | null;
  user?: string | null;
  state?: AtlasConversationState | null;
  page?: number;
  limit?: number;
}

export interface AtlasConversationRow {
  _id: string;
  platform: string;
  user: string;
  title: string;
  messageCount: number;
  totalTokens: number;
  costUsd: number | null;
  lastMessageAt: Date;
  createdAt: Date | null;
  deleted: boolean;
}

export interface AtlasConversationsPage {
  data: AtlasConversationRow[];
  pagination: { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

const MAX_LIMIT = 100;

@Injectable()
export class FindAtlasConversationsPageService {
  constructor(
    @InjectModel(AssistantConversation.name) private readonly model: Model<AssistantConversationDocument>,
    @InjectModel(AssistantMessage.name) private readonly messageModel: Model<AssistantMessageDocument>,
  ) {}

  async execute(input: FindAtlasConversationsInput): Promise<AtlasConversationsPage> {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 20)));
    const ids = (list: string[]) => list.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));

    const filter: FilterQuery<AssistantConversationDocument> = {};
    if (input.platforms) filter.platform = { $in: ids(input.platforms) };
    if (input.user) filter.user = { $in: ids([input.user]) };
    if (input.state) filter.deleted = input.state === 'deleted';

    const [rows, totalItems] = await Promise.all([
      this.model
        .find(filter)
        .sort({ lastMessageAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.model.countDocuments(filter),
    ]);

    const pricing = atlasPricing();
    const usage = pricing
      ? await this.messageModel.aggregate<{ _id: unknown; prompt: number; completion: number }>([
          { $match: { conversation: { $in: rows.map((row) => row._id) } } },
          { $group: { _id: '$conversation', prompt: { $sum: { $ifNull: ['$promptTokens', 0] } }, completion: { $sum: { $ifNull: ['$completionTokens', 0] } } } },
        ])
      : [];
    const usageOf = new Map(usage.map((row) => [String(row._id), row]));

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return {
      data: rows.map((row) => {
        const used = usageOf.get(String(row._id));
        return {
          _id: String(row._id),
          platform: String(row.platform),
          user: String(row.user),
          title: row.title ?? '',
          messageCount: row.messageCount ?? 0,
          totalTokens: row.totalTokens ?? 0,
          costUsd: estimateCost(used?.prompt ?? 0, used?.completion ?? 0, pricing),
          lastMessageAt: row.lastMessageAt,
          createdAt: row.createdAt ?? null,
          deleted: Boolean(row.deleted),
        };
      }),
      pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }
}
