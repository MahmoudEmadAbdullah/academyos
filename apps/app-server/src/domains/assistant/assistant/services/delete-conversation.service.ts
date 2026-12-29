import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { AtlasRunService } from './atlas-run.service';
import { ConversationPersistenceService } from './conversation-persistence.service';
import { SessionManagerService } from './session-manager.service';

@Injectable()
export class DeleteConversationService {
  private readonly logger = new Logger(DeleteConversationService.name);

  constructor(
    private readonly persistence: ConversationPersistenceService,
    private readonly sessions: SessionManagerService,
    private readonly atlasRunService: AtlasRunService,
  ) {}

  async execute(
    conversationId: string,
    platformId: string,
    userId: string,
  ): Promise<void> {
    const conversation = await this.persistence.findOwned(
      conversationId,
      platformId,
      userId,
    );
    if (!conversation) throw new NotFoundException('المحادثة غير موجودة');

    await this.atlasRunService
      .stopActive(conversationId, { platformId, userId })
      .catch((error: Error) =>
        this.logger.warn(
          `stopping run of ${conversationId} failed: ${error?.message}`,
        ),
      );

    conversation.deleted = true;
    await conversation.save();

    await this.sessions
      .reset(platformId, userId, conversationId)
      .catch((error: Error) => {
        this.logger.warn(
          `clearing session ${conversationId} failed: ${error?.message}`,
        );
      });
  }
}
