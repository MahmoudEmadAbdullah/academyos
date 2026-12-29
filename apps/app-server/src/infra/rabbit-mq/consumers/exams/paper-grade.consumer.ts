import { Injectable } from '@nestjs/common';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { PaperGradeMessage } from 'src/domains/exams/paper/dto/paper-grade.message';
import { GradePaperAnswersService } from 'src/domains/exams/paper/grading/services';

@Injectable()
export class PaperGradeConsumer extends BaseConsumer<PaperGradeMessage> {
  protected queueName = QUEUES.EXAM_PAPER_GRADE;
  protected deadLetterQueueName = `${QUEUES.EXAM_PAPER_GRADE}-dead-letter`;
  protected prefetchCount = 1;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly gradePaperAnswersService: GradePaperAnswersService,
  ) {
    super(channelManager, queueManager);
  }

  protected handleMessage(message: PaperGradeMessage): Promise<void> {
    return this.gradePaperAnswersService.execute(message);
  }
}
