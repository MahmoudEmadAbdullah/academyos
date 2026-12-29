import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PAYMENT_PROVIDERS } from '../../payment-providers/payment-providers.registry';
import { PaymentProviderDefinition } from '../../payment-providers/payment-provider.types';
import { PaymentInstallation, PaymentInstallationDocument } from '../schemas/payment-installation.schema';

export interface CatalogEntry {
  provider: PaymentProviderDefinition;
  installations: PaymentInstallationDocument[];
}

@Injectable()
export class FindPaymentCatalogService {
  constructor(
    @InjectModel(PaymentInstallation.name) private readonly model: Model<PaymentInstallationDocument>,
  ) {}

  async execute(platformId: string): Promise<CatalogEntry[]> {
    const installations = await this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .sort({ position: 1, createdAt: 1 });

    return PAYMENT_PROVIDERS.map((provider) => ({
      provider,
      installations: installations.filter((installation) => installation.provider === provider.key),
    }));
  }
}
