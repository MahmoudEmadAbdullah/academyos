import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { activeFilter } from 'src/shared/utils/active-filter.util';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Currency, CurrencyDocument } from '../schemas/currency.schema';
import { FindAllCurrenciesDto } from '../dto/find-all-currencies.dto';

@Injectable()
export class FindAllCurrenciesService {
  constructor(
    @InjectModel(Currency.name) private readonly currencyModel: Model<CurrencyDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(data: FindAllCurrenciesDto) {
    const query: FilterQuery<CurrencyDocument> = { deleted: false };

    Object.assign(query, activeFilter(data.active));
    if (data.search) {
      query.$or = [
        { title: { $regex: data.search, $options: 'i' } },
        { currencyCode: { $regex: data.search, $options: 'i' } },
      ];
    }

    return this.pagination.paginate(this.currencyModel, query, {
      page: data.page,
      limit: data.limit,
      sort: data.sort ?? 'title',
    });
  }
}
