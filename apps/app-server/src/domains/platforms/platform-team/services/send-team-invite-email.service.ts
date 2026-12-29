import { Injectable, Logger } from '@nestjs/common';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { StudentNoticeMessage } from 'src/domains/notifications/notices/services/send-student-notice.service';
import { requestLocale } from 'src/shared/i18n/request-locale';

export interface TeamInviteEmail {
  to: string;
  platformName: string;
  logoUrl: string | null;
  roleTitle: string;
  inviterName: string;
  link: string;
}

@Injectable()
export class SendTeamInviteEmailService {
  private readonly logger = new Logger(SendTeamInviteEmailService.name);

  constructor(private readonly rabbitMqService: RabbitMqService) {}

  async execute(input: TeamInviteEmail): Promise<void> {
    const locale = requestLocale() ?? 'ar';
    const message: StudentNoticeMessage =
      locale === 'en'
        ? {
            to: input.to,
            brandName: input.platformName,
            logoUrl: input.logoUrl,
            subject: 'Invitation to join the team',
            title: `Invitation to join the ${input.platformName} team`,
            lines: [
              `${input.inviterName} invited you to join the “${input.platformName}” team as “${input.roleTitle}”.`,
              'Open the link below to view and accept the invitation. The link is valid for seven days.',
              'If you were not expecting this invitation, you can ignore this message.',
            ],
            action: { label: 'View the invitation', url: input.link },
            locale,
          }
        : this.arabic(input);

    try {
      await this.rabbitMqService.pushToQueue(QUEUES.SEND_EMAIL_NOTICE, message, { useDLQ: true });
    } catch (error) {
      this.logger.warn(`بريد الدعوة ماتبعتش · ${(error as Error).message}`);
    }
  }

  private arabic(input: TeamInviteEmail): StudentNoticeMessage {
    return {
      to: input.to,
      brandName: input.platformName,
      logoUrl: input.logoUrl,
      subject: 'دعوة للانضمام إلى الفريق',
      title: `دعوة للانضمام إلى فريق ${input.platformName}`,
      lines: [
        `دعاك ${input.inviterName} للانضمام إلى فريق «${input.platformName}» بدور «${input.roleTitle}».`,
        'افتح الرابط التالي لعرض الدعوة وقبولها. الرابط صالح لمدّة سبعة أيام.',
        'إن لم تكن تتوقّع هذه الدعوة، يمكنك تجاهل هذه الرسالة.',
      ],
      action: { label: 'عرض الدعوة', url: input.link },
      locale: 'ar',
    };
  }
}
