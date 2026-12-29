import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_TRANSFER_METHODS } from 'src/shared/constants';
import { TransferMethod, TransferMethodDocument } from '../schemas/transfer-method.schema';

@Injectable()
export class EnsureDefaultTransferMethodsService {
  private readonly logger = new Logger(EnsureDefaultTransferMethodsService.name);

  constructor(@InjectModel(TransferMethod.name) private readonly model: Model<TransferMethodDocument>) {}

  async execute(): Promise<void> {
    if (await this.model.exists({})) return;

    await this.model.insertMany(
      DEFAULT_TRANSFER_METHODS.map((seed, order) => ({ ...seed, currency: null, active: true, order })),
    );
    this.logger.log(`✅ transfer methods seeded · ${DEFAULT_TRANSFER_METHODS.length}`);
  }
}
