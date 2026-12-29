import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { City, CityDocument } from '../schemas/city.schema';
import { CITY_POPULATE } from './find-all-cities.service';

@Injectable()
export class FindCitiesByIdsService {
  constructor(
    @InjectModel(City.name) private readonly cityModel: Model<CityDocument>,
  ) {}

  async execute(ids: string[]): Promise<CityDocument[]> {
    const objectIds = ids
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    if (!objectIds.length) return [];

    return this.cityModel
      .find({ _id: { $in: objectIds }, deleted: false })
      .populate(CITY_POPULATE);
  }
}
