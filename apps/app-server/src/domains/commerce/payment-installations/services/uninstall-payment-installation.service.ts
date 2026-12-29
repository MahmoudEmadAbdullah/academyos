import { Injectable } from '@nestjs/common';
import { PaymentInstallationDocument } from '../schemas/payment-installation.schema';
import { FindPaymentInstallationService } from './find-payment-installation.service';

@Injectable()
export class UninstallPaymentInstallationService {
  constructor(private readonly findPaymentInstallationService: FindPaymentInstallationService) {}

  async execute(platformId: string, id: string): Promise<PaymentInstallationDocument> {
    const installation = await this.findPaymentInstallationService.execute(platformId, id);
    installation.deleted = true;
    installation.enabled = false;
    installation.secrets = new Map();
    installation.secretHints = new Map();
    return installation.save();
  }
}
