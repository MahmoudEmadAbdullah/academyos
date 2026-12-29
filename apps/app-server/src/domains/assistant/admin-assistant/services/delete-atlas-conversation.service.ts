import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AssistantConversation, AssistantConversationDocument } from '../../assistant/schemas/assistant-conversation.schema';
import { DeleteConversationService } from '../../assistant/services/delete-conversation.service';

@Injectable()
export class DeleteAtlasConversationService {
  constructor(
    @InjectModel(AssistantConversation.name) private readonly model: Model<AssistantConversationDocument>,
    private readonly deleteConversationService: DeleteConversationService,
  ) {}

  async execute(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('المحادثة غير موجودة');
    const conversation = await this.model.findOne({ _id: id, deleted: { $ne: true } }).select('platform user').lean();
    if (!conversation) throw new NotFoundException('المحادثة غير موجودة');
    await this.deleteConversationService.execute(id, String(conversation.platform), String(conversation.user));
  }
}
