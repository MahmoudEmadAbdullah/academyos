import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { DEFAULT_PLATFORM_LOCALE, SupportedLocale, isSupportedLocale } from 'src/shared/constants';

export interface StudentNoticeMessage {
  to: string;
  brandName: string;
  logoUrl: string | null;
  subject: string;
  title: string;
  lines: string[];
  action: { label: string; url: string } | null;
  locale: SupportedLocale;
}

export interface NoticeCopy {
  subject: string;
  title: string;
  lines: string[];
  action?: { label: string; path: string } | null;
}

export type NoticeCopyByLocale = (locale: SupportedLocale) => NoticeCopy;

export interface StudentNoticeInput {
  platform: Types.ObjectId | string;
  platformAccount: Types.ObjectId | string;
  copy: NoticeCopyByLocale;
}

export interface EmailNoticeInput {
  platform: Types.ObjectId | string;
  email: string;
  copy: NoticeCopyByLocale;
}

@Injectable()
export class SendStudentNoticeService {
  private readonly logger = new Logger(SendStudentNoticeService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(input: StudentNoticeInput): Promise<void> {
    try {
      const platformId = new Types.ObjectId(String(input.platform));

      const [student, platform] = await Promise.all([
        this.connection
          .model('PlatformAccount')
          .findOne({ _id: new Types.ObjectId(String(input.platformAccount)), platform: platformId, deleted: false })
          .select('account locale')
          .lean<{ account: Types.ObjectId; locale?: string | null } | null>(),
        this.connection.model('Platform').findById(platformId).populate('logo', 'path'),
      ]);
      if (!student || !platform) return;

      const account = await this.connection
        .model('Account')
        .findById(student.account)
        .select('email')
        .lean<{ email?: string | null } | null>();
      if (!account?.email) return;

      await this.push(platform, account.email, input.copy, await this.languages(platformId, student.locale));
    } catch (error) {
      this.logger.warn(`إشعار ماتبعتش — ${(error as Error).message}`);
    }
  }

  async toEmail(input: EmailNoticeInput): Promise<void> {
    try {
      const platform = await this.connection
        .model('Platform')
        .findById(new Types.ObjectId(String(input.platform)))
        .populate('logo', 'path');
      if (!platform) return;

      await this.push(platform, input.email, input.copy, await this.languages(platform._id as Types.ObjectId, null));
    } catch (error) {
      this.logger.warn(`إشعار ماتبعتش — ${(error as Error).message}`);
    }
  }

  private async languages(
    platform: Types.ObjectId,
    preferred: string | null | undefined,
  ): Promise<{ locale: SupportedLocale; defaultLocale: SupportedLocale }> {
    const rows = await this.connection
      .model('PlatformLanguage')
      .find({ platform, deleted: false }, { locale: 1, isDefault: 1, published: 1 })
      .lean<{ locale: string; isDefault: boolean; published: boolean }[]>();
    const fallback = rows.find((row) => row.isDefault)?.locale;
    const defaultLocale = isSupportedLocale(fallback) ? fallback : (DEFAULT_PLATFORM_LOCALE as SupportedLocale);
    const usable = isSupportedLocale(preferred) && rows.some((row) => row.locale === preferred && (row.published || row.isDefault));
    return { locale: usable ? (preferred as SupportedLocale) : defaultLocale, defaultLocale };
  }

  private async push(
    platform: { get(key: string): unknown },
    to: string,
    copyOf: NoticeCopyByLocale,
    { locale, defaultLocale }: { locale: SupportedLocale; defaultLocale: SupportedLocale },
  ): Promise<void> {
    {
      const input = copyOf(locale);
      const origin = String((platform as unknown as { url?: string }).url ?? '').replace(/\/+$/, '');
      const base = origin && locale !== defaultLocale ? `${origin}/${locale}` : origin;
      const path = input.action?.path ?? '';
      const message: StudentNoticeMessage = {
        to,
        brandName: String(platform.get('name') ?? ''),
        logoUrl: (platform.get('logo') as { fileUrl?: string } | null)?.fileUrl ?? null,
        subject: input.subject,
        title: input.title,
        lines: input.lines,
        action: input.action && base && path.startsWith('/') ? { label: input.action.label, url: `${base}${path}` } : null,
        locale,
      };

      await this.rabbitMqService.pushToQueue(QUEUES.SEND_EMAIL_NOTICE, message, { useDLQ: true });
    }
  }
}
