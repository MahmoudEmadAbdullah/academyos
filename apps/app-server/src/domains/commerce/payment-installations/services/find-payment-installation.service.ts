import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { PaymentInstallation, PaymentInstallationDocument } from '../schemas/payment-installation.schema';

@Injectable()
export class FindPaymentInstallationService {
  constructor(
    @InjectModel(PaymentInstallation.name) private readonly model: Model<PaymentInstallationDocument>,
  ) {}

  async execute(platformId: string, id: string): Promise<PaymentInstallationDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('طريقة الدفع غير موجودة');

    const installation = await this.model.findOne({
      ...query,
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });

    if (!installation) throw new NotFoundException('طريقة الدفع غير موجودة');
    return installation;
  }

  async forWebhook(id: string): Promise<PaymentInstallationDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.model.findOne({ _id: new Types.ObjectId(id), deleted: false });
  }
}
