import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProviderConfig } from '../../payment-providers/payment-provider.types';
import { open, seal, SealedSecret } from 'src/shared/utils/secret-box.util';
import { PaymentInstallationDocument } from '../schemas/payment-installation.schema';

@Injectable()
export class InstallationConfigService {
  private readonly logger = new Logger(InstallationConfigService.name);
  private readonly key: string;

  constructor(config: ConfigService) {
    this.key = config.get<string>('paymentCredentialsKey') ?? '';
    if (!this.key) {
      this.logger.warn('⏭️  PAYMENT_CREDENTIALS_KEY ناقص — حفظ مفاتيح بوابات الدفع مقفول');
    }
  }

  get canStoreSecrets(): boolean {
    return Boolean(this.key);
  }

  seal(plain: string): SealedSecret {
    if (!this.key) {
      throw new BadRequestException({
        code: 'PAYMENT_KEY_NOT_CONFIGURED',
        message: 'تشفير مفاتيح الدفع غير مهيّأ على الخادم — يُرجى التواصل مع الدعم',
      });
    }
    return seal(plain, this.key);
  }

  resolve(installation: PaymentInstallationDocument): ProviderConfig {
    const config: ProviderConfig = Object.fromEntries(installation.settings ?? new Map());
    for (const [field, sealed] of installation.secrets ?? new Map()) {
      config[field] = open(sealed, this.key);
    }
    return config;
  }
}
