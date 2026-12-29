import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OTP_TTL_SEC } from 'src/shared/constants';
import { QUEUES } from '../../queues.constants';
import { BaseConsumer } from '../base.consumer';
import { RabbitMqChannelManager } from '../../services/rabbitmq.channel.manager';
import { RabbitMqQueueManager } from '../../services/rabbitmq.queue.manager';
import { OtpBrand } from 'src/domains/users/verification/dto/otp-brand.dto';
import { SendEmailService } from 'src/domains/notifications/emails/services';
import { otpEmail, otpSubject } from 'src/domains/notifications/emails/templates/otp.template';
import { OtpPurpose } from '@academyos/enums';

interface EmailOtpMessage {
  to: string;
  code: string;
  purpose?: OtpPurpose;
  brand?: OtpBrand | null;
  locale?: string | null;
}

@Injectable()
export class SendEmailOtpConsumer extends BaseConsumer<EmailOtpMessage> {
  protected queueName = QUEUES.SEND_EMAIL_OTP;
  protected deadLetterQueueName = `${QUEUES.SEND_EMAIL_OTP}-dead-letter`;

  constructor(
    channelManager: RabbitMqChannelManager,
    queueManager: RabbitMqQueueManager,
    private readonly sendEmailService: SendEmailService,
    private readonly config: ConfigService,
  ) {
    super(channelManager, queueManager);
  }

  protected async handleMessage(data: EmailOtpMessage): Promise<void> {
    const { to, code, purpose, brand } = data;
    const locale = data.locale ?? undefined;

    const brandName = brand?.displayName?.trim() || 'AcademyOS';
    const address =
      this.config.get<string>('EMAIL_FROM') ?? this.config.get<string>('EMAIL_USER') ?? '';

    const from = `${sanitizeName(brandName)} <${address}>`;

    await this.sendEmailService.execute({
      to,
      from,
      replyTo: brand?.replyTo ?? undefined,
      subject: otpSubject(brandName, purpose, locale),
      html: otpEmail({
        code,
        brandName,
        logoUrl: brand?.logoUrl,
        purpose,
        minutes: Math.round(OTP_TTL_SEC / 60),
        locale,
        house: !brand,
      }),
      text: `${otpSubject(brandName, purpose, locale)}: ${code}`,
    });
  }
}

const sanitizeName = (value: string): string =>
  value.replace(/["\\<>,;\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
