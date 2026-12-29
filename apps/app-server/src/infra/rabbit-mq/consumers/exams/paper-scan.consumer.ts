import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { PaperScanMessage } from 'src/domains/exams/paper/dto/paper-scan.message';
import { ProcessPaperScanService } from 'src/domains/exams/paper/services';

@Injectable()
export class PaperScanConsumer extends BaseConsumer<PaperScanMessage> {
  protected queueName = QUEUES.EXAM_PAPER_SCAN;
  protected deadLetterQueueName = `${QUEUES.EXAM_PAPER_SCAN}-dead-letter`;
  protected prefetchCount = 1;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly processPaperScanService: ProcessPaperScanService,
  ) {
    super(channelManager, queueManager);
  }

  protected handleMessage(message: PaperScanMessage): Promise<void> {
    return this.processPaperScanService.execute(message);
  }
}
