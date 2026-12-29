import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Country, CountryDocument } from '../schemas/country.schema';
import { COUNTRY_POPULATE } from './find-all-countries.service';

@Injectable()
export class FindCountryByIdService {
  constructor(
    @InjectModel(Country.name) private readonly countryModel: Model<CountryDocument>,
  ) {}

  async execute(countryId: string): Promise<CountryDocument> {
    const query = resolveIdQuery(countryId);
    if (!query) throw new NotFoundException('الدولة غير موجودة');

    const country = await this.countryModel
      .findOne({ ...query, deleted: false })
      .populate(COUNTRY_POPULATE);

    if (!country) throw new NotFoundException('الدولة غير موجودة');
    return country;
  }
}
