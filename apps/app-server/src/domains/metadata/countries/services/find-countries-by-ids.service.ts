import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Country, CountryDocument } from '../schemas/country.schema';
import { COUNTRY_POPULATE } from './find-all-countries.service';

@Injectable()
export class FindCountriesByIdsService {
  constructor(
    @InjectModel(Country.name) private readonly countryModel: Model<CountryDocument>,
  ) {}

  async execute(ids: string[]): Promise<CountryDocument[]> {
    const objectIds = ids
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    if (!objectIds.length) return [];

    return this.countryModel
      .find({ _id: { $in: objectIds }, deleted: false })
      .populate(COUNTRY_POPULATE);
  }
}
