import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  AssistantMessage,
  AssistantMessageDocument,
} from '../schemas/assistant-message.schema';
import { ConversationPersistenceService } from './conversation-persistence.service';

@Injectable()
export class FindConversationMessagesService {
  constructor(
    @InjectModel(AssistantMessage.name)
    private readonly model: Model<AssistantMessageDocument>,
    private readonly persistence: ConversationPersistenceService,
  ) {}

  async execute(input: {
    conversationId: string;
    platformId: string;
    userId: string;
    page?: number;
    limit?: number;
  }) {
    const conversation = await this.persistence.findOwned(
      input.conversationId,
      input.platformId,
      input.userId,
    );
    if (!conversation) throw new NotFoundException('المحادثة غير موجودة');

    const limit = Math.min(Math.max(input.limit ?? 100, 1), 200);
    const page = Math.max(input.page ?? 1, 1);
    const filter = { conversation: conversation._id };

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return { conversation, items, total, page, limit };
  }
}
