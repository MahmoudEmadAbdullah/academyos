import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Currency, CurrencyDocument } from '../schemas/currency.schema';
import { FindCountryByIdService } from '../../countries/services';

@Injectable()
export class FindCurrencyByCountryService {
  constructor(
    @InjectModel(Currency.name) private readonly currencyModel: Model<CurrencyDocument>,
    private readonly findCountryByIdService: FindCountryByIdService,
  ) {}

  async execute(countryId: string): Promise<CurrencyDocument> {
    const country = await this.findCountryByIdService.execute(countryId);

    if (!country.currency) throw new NotFoundException('الدولة ليس لها عملة');

    const currency = await this.currencyModel.findOne({
      _id: country.currency,
      deleted: false,
    });

    if (!currency) throw new NotFoundException('العملة غير موجودة');
    return currency;
  }
}
