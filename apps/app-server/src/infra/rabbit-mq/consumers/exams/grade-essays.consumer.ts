import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { GradeEssaysMessage } from 'src/domains/exams/grading/dto/grade-essays.message';
import { GradeEssayBatchService } from 'src/domains/exams/grading/services';

@Injectable()
export class GradeEssaysConsumer extends BaseConsumer<GradeEssaysMessage> {
  protected queueName = QUEUES.EXAM_GRADE_ESSAYS;
  protected deadLetterQueueName = `${QUEUES.EXAM_GRADE_ESSAYS}-dead-letter`;
  protected prefetchCount = 2;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly gradeEssayBatchService: GradeEssayBatchService,
  ) {
    super(channelManager, queueManager);
  }

  protected handleMessage(message: GradeEssaysMessage): Promise<void> {
    return this.gradeEssayBatchService.execute(message);
  }
}
