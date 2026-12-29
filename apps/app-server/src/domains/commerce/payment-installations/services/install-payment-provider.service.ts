import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { getProvider } from '../../payment-providers/payment-providers.registry';
import { PaymentInstallation, PaymentInstallationDocument } from '../schemas/payment-installation.schema';
import { PaymentProviderKey } from '@academyos/enums';

@Injectable()
export class InstallPaymentProviderService {
  constructor(
    @InjectModel(PaymentInstallation.name) private readonly model: Model<PaymentInstallationDocument>,
  ) {}

  async execute(platformId: string, key: PaymentProviderKey, userId: string | null): Promise<PaymentInstallationDocument> {
    const provider = getProvider(key);
    const platform = new Types.ObjectId(platformId);

    if (provider.singleton && (await this.model.exists({ platform, provider: key, deleted: false }))) {
      throw new ConflictException(`${provider.name} متثبّت بالفعل`);
    }

    const last = await this.model.findOne({ platform, deleted: false }).sort({ position: -1 }).select('position').lean();

    return this.model.create({
      platform,
      provider: key,
      position: (last?.position ?? -1) + 1,
      installedBy: userId ? new Types.ObjectId(userId) : null,
    });
  }
}
