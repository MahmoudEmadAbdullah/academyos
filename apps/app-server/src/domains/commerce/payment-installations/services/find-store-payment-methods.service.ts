import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { supportsCurrency } from '../../payment-providers/payment-provider.types';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { PaymentInstallation, PaymentInstallationDocument } from '../schemas/payment-installation.schema';

@Injectable()
export class FindStorePaymentMethodsService {
  constructor(
    @InjectModel(PaymentInstallation.name) private readonly model: Model<PaymentInstallationDocument>,
  ) {}

  async execute(platformId: string, currency: string | null): Promise<PaymentInstallationDocument[]> {
    const rows = await this.model
      .find({ platform: new Types.ObjectId(platformId), enabled: true, configured: true, deleted: false })
      .sort({ position: 1 });
    return rows.filter((row) => supportsCurrency(getProvider(row.provider), currency));
  }
}
