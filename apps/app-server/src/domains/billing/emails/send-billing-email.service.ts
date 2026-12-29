import { Injectable, Logger } from '@nestjs/common';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';

export interface BillingEmail {
  to: string;
  subject: string;
  title: string;
  lines: string[];
  path?: string;
  actionLabel?: string;
}

const BRAND = 'أكاديمي أو إس';

@Injectable()
export class SendBillingEmailService {
  private readonly logger = new Logger(SendBillingEmailService.name);

  constructor(private readonly rabbitMqService: RabbitMqService) {}

  async execute(email: BillingEmail): Promise<void> {
    if (!email.to) return;
    const origin = (process.env.DASHBOARD_ORIGIN || 'http://localhost:3000').replace(/\/$/, '');

    try {
      await this.rabbitMqService.pushToQueue(
        QUEUES.SEND_EMAIL_NOTICE,
        {
          to: email.to,
          brandName: BRAND,
          logoUrl: null,
          subject: email.subject,
          title: email.title,
          lines: email.lines,
          action: email.path ? { label: email.actionLabel ?? 'فتح لوحة التحكم', url: `${origin}${email.path}` } : null,
        },
        { useDLQ: true },
      );
    } catch (error) {
      this.logger.warn(`بريد الفوترة ماتبعتش · ${(error as Error).message}`);
    }
  }
}

export const formatEgp = (minor: number): string =>
  `${new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(minor / 100)} ج.م`;

export const formatDay = (date: Date): string =>
  new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(date);
