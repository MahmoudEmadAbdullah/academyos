import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AssistantConversation,
  AssistantConversationDocument,
} from '../schemas/assistant-conversation.schema';

@Injectable()
export class FindConversationsService {
  constructor(
    @InjectModel(AssistantConversation.name)
    private readonly model: Model<AssistantConversationDocument>,
  ) {}

  async execute(input: {
    platformId: string;
    userId: string;
    page?: number;
    limit?: number;
  }) {
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 100);
    const page = Math.max(input.page ?? 1, 1);
    const filter = {
      platform: new Types.ObjectId(input.platformId),
      user: new Types.ObjectId(input.userId),
      deleted: false,
      messageCount: { $gt: 0 },
    };

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ lastMessageAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }
}
