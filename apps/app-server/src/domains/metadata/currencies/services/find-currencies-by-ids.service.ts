import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Currency, CurrencyDocument } from '../schemas/currency.schema';

@Injectable()
export class FindCurrenciesByIdsService {
  constructor(
    @InjectModel(Currency.name) private readonly currencyModel: Model<CurrencyDocument>,
  ) {}

  async execute(ids: string[]): Promise<CurrencyDocument[]> {
    const objectIds = ids
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    if (!objectIds.length) return [];

    return this.currencyModel.find({ _id: { $in: objectIds }, deleted: false });
  }
}
