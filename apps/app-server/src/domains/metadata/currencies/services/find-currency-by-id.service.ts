import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Currency, CurrencyDocument } from '../schemas/currency.schema';

@Injectable()
export class FindCurrencyByIdService {
  constructor(
    @InjectModel(Currency.name) private readonly currencyModel: Model<CurrencyDocument>,
  ) {}

  async execute(currencyId: string): Promise<CurrencyDocument> {
    const query = resolveIdQuery(currencyId);
    if (!query) throw new NotFoundException('العملة غير موجودة');

    const currency = await this.currencyModel.findOne({ ...query, deleted: false });

    if (!currency) throw new NotFoundException('العملة غير موجودة');
    return currency;
  }
}
