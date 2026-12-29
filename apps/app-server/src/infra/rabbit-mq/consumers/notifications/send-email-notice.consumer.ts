import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { SendEmailService } from 'src/domains/notifications/emails/services';
import { noticeEmail } from 'src/domains/notifications/emails/templates/notice.template';
import { StudentNoticeMessage } from 'src/domains/notifications/notices/services/send-student-notice.service';

@Injectable()
export class SendEmailNoticeConsumer extends BaseConsumer<StudentNoticeMessage> {
  protected queueName = QUEUES.SEND_EMAIL_NOTICE;
  protected deadLetterQueueName = `${QUEUES.SEND_EMAIL_NOTICE}-dead-letter`;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly sendEmailService: SendEmailService,
    private readonly config: ConfigService,
  ) {
    super(channelManager, queueManager);
  }

  protected async handleMessage(data: StudentNoticeMessage): Promise<void> {
    if (!this.sendEmailService.isConfigured) {
      this.logger.warn(`⏭️ إشعار ماتبعتش (البريد غير مفعّل): ${data.subject}`);
      return;
    }

    const brandName = data.brandName?.trim() || 'AcademyOS';
    const address = this.config.get<string>('EMAIL_FROM') ?? this.config.get<string>('EMAIL_USER') ?? '';

    await this.sendEmailService.execute({
      to: data.to,
      from: `${brandName.replace(/["\\<>,;\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)} <${address}>`,
      subject: `${data.subject} · ${brandName}`,
      html: noticeEmail({
        brandName,
        logoUrl: data.logoUrl,
        title: data.title,
        lines: data.lines,
        action: data.action,
        locale: data.locale ?? undefined,
        house: !data.brandName?.trim(),
      }),
      text: [data.title, ...data.lines, data.action?.url ?? ''].filter(Boolean).join('\n'),
    });
  }
}
