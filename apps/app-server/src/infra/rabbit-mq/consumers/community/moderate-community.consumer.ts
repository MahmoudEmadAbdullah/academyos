import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { ModerateCommunityContentService, type CommunityModerationMessage } from 'src/domains/community/community/services';

@Injectable()
export class ModerateCommunityConsumer extends BaseConsumer<CommunityModerationMessage> {
  protected queueName = QUEUES.COMMUNITY_MODERATION;
  protected deadLetterQueueName = `${QUEUES.COMMUNITY_MODERATION}-dead-letter`;
  protected prefetchCount = 2;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly moderateCommunityContentService: ModerateCommunityContentService,
  ) {
    super(channelManager, queueManager);
  }

  protected handleMessage(message: CommunityModerationMessage): Promise<void> {
    return this.moderateCommunityContentService.execute(message);
  }
}
