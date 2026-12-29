import { BadRequestException, Injectable } from '@nestjs/common';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { PaymentInstallationDocument } from '../schemas/payment-installation.schema';
import { FindPaymentInstallationService } from './find-payment-installation.service';

@Injectable()
export class SetPaymentInstallationEnabledService {
  constructor(private readonly findPaymentInstallationService: FindPaymentInstallationService) {}

  async execute(platformId: string, id: string, enabled: boolean): Promise<PaymentInstallationDocument> {
    const installation = await this.findPaymentInstallationService.execute(platformId, id);

    if (enabled) {
      if (!installation.configured) throw new BadRequestException('يُرجى إكمال البيانات المطلوبة أولًا');
      if (getProvider(installation.provider).gateway && installation.lastTestOk !== true) {
        throw new BadRequestException('اختبر الاتصال بنجاح الأول');
      }
    }

    installation.enabled = enabled;
    return installation.save();
  }
}
