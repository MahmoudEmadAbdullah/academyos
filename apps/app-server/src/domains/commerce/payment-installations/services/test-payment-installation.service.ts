import { BadRequestException, Injectable } from '@nestjs/common';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { PaymentInstallationDocument } from '../schemas/payment-installation.schema';
import { FindPaymentInstallationService } from './find-payment-installation.service';
import { InstallationConfigService } from './installation-config.service';

@Injectable()
export class TestPaymentInstallationService {
  constructor(
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly installationConfigService: InstallationConfigService,
  ) {}

  async execute(platformId: string, id: string): Promise<PaymentInstallationDocument> {
    const installation = await this.findPaymentInstallationService.execute(platformId, id);
    const provider = getProvider(installation.provider);

    if (!installation.configured) throw new BadRequestException('يُرجى إكمال البيانات المطلوبة أولًا');

    let error: string | null = null;
    if (provider.gateway) {
      try {
        await provider.gateway.testConnection(this.installationConfigService.resolve(installation));
      } catch (caught) {
        error = (caught as Error).message?.slice(0, 300) || 'فشل الاتصال';
      }
    }

    installation.lastTestedAt = new Date();
    installation.lastTestOk = !error;
    installation.lastTestError = error;
    return installation.save();
  }
}
