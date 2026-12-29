import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { City, CityDocument } from '../schemas/city.schema';

@Injectable()
export class FindCitiesByCountryService {
  constructor(
    @InjectModel(City.name) private readonly cityModel: Model<CityDocument>,
  ) {}

  async execute(countryId: string): Promise<CityDocument[]> {
    if (!Types.ObjectId.isValid(countryId)) {
      throw new NotFoundException('الدولة غير موجودة');
    }

    return this.cityModel
      .find({ country: new Types.ObjectId(countryId), deleted: false, active: true })
      .sort('name');
  }
}
