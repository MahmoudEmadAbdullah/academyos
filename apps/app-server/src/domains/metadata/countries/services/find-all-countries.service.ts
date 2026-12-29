import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { activeFilter } from 'src/shared/utils/active-filter.util';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Country, CountryDocument } from '../schemas/country.schema';
import { FindAllCountriesDto } from '../dto/find-all-countries.dto';

export const COUNTRY_POPULATE = [
  { path: 'currency', select: 'title currencyCode currencySymbol' },
];

@Injectable()
export class FindAllCountriesService {
  constructor(
    @InjectModel(Country.name) private readonly countryModel: Model<CountryDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(data: FindAllCountriesDto) {
    const query: FilterQuery<CountryDocument> = { deleted: false };

    Object.assign(query, activeFilter(data.active));
    if (data.search) query.name = { $regex: data.search, $options: 'i' };

    return this.pagination.paginate(this.countryModel, query, {
      page: data.page,
      limit: data.limit,
      sort: data.sort ?? 'name',
      populate: COUNTRY_POPULATE,
    });
  }
}
