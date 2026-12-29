import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { City, CityDocument } from '../schemas/city.schema';
import { CITY_POPULATE } from './find-all-cities.service';

@Injectable()
export class FindCityByIdService {
  constructor(
    @InjectModel(City.name) private readonly cityModel: Model<CityDocument>,
  ) {}

  async execute(cityId: string): Promise<CityDocument> {
    const query = resolveIdQuery(cityId);
    if (!query) throw new NotFoundException('المدينة غير موجودة');

    const city = await this.cityModel
      .findOne({ ...query, deleted: false })
      .populate(CITY_POPULATE);

    if (!city) throw new NotFoundException('المدينة غير موجودة');
    return city;
  }
}
