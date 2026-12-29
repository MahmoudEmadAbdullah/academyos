import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Country, CountryDocument } from '../schemas/country.schema';
import { COUNTRY_POPULATE } from './find-all-countries.service';

@Injectable()
export class FindCountryByCodeService {
  constructor(
    @InjectModel(Country.name) private readonly countryModel: Model<CountryDocument>,
  ) {}

  async execute(code: string): Promise<CountryDocument> {
    const country = await this.countryModel
      .findOne({ code: code.toUpperCase(), deleted: false })
      .populate(COUNTRY_POPULATE);

    if (!country) throw new NotFoundException('الدولة غير موجودة');
    return country;
  }
}
