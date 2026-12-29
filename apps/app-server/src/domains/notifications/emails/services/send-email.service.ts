import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { SendEmailDto } from '../dto/send-email.dto';

const RETRIES = 2;
const RETRY_DELAY_MS = 1000;

@Injectable()
export class SendEmailService implements OnModuleInit {
  private readonly logger = new Logger(SendEmailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    if (!this.isConfigured) {
      this.logger.warn('⏭️  البريد غير مفعّل — EMAIL_HOST/USER/PASSWORD ناقصة');
    }
  }

  get isConfigured(): boolean {
    return Boolean(
      this.config.get<string>('EMAIL_HOST') &&
        this.config.get<string>('EMAIL_USER') &&
        this.config.get<string>('EMAIL_PASSWORD'),
    );
  }

  async verify(): Promise<boolean> {
    if (!this.isConfigured) return false;

    try {
      await this.connection().verify();
      this.logger.log('✅ SMTP جاهز');
      return true;
    } catch (error) {
      this.logger.error('❌ فشل التحقق من SMTP', error as Error);
      return false;
    }
  }

  async execute(options: SendEmailDto, attempt = 0): Promise<void> {
    if (!this.isConfigured) {
      throw new Error('البريد غير مفعّل على هذه البيئة');
    }

    try {
      const info = await this.connection().sendMail({
        from: options.from ?? this.defaultFrom(),
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
        replyTo: options.replyTo,
      });

      if (info.rejected?.length) {
        throw new Error(`اترفضوا: ${info.rejected.join(', ')}`);
      }

      this.logger.log(`📧 اتبعت لـ ${options.to}`);
    } catch (error) {
      if (attempt < RETRIES) {
        this.logger.warn(`🔁 إعادة محاولة (${attempt + 1}) لـ ${options.to}`);
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        return this.execute(options, attempt + 1);
      }

      this.logger.error(`❌ فشل الإرسال لـ ${options.to}`, error as Error);
      throw error;
    }
  }

  private connection(): Transporter {
    if (this.transporter) return this.transporter;

    const port = Number(this.config.get('EMAIL_PORT') ?? 587);

    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('EMAIL_HOST'),
      port,
      secure: port === 465,
      auth: {
        user: this.config.get<string>('EMAIL_USER'),
        pass: (this.config.get<string>('EMAIL_PASSWORD') ?? '').replace(/\s+/g, ''),
      },
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      rateLimit: 5,
    });

    return this.transporter;
  }

  private defaultFrom(): string {
    const address = this.config.get<string>('EMAIL_FROM') ?? this.config.get<string>('EMAIL_USER');
    return `AcademyOS <${address}>`;
  }
}
