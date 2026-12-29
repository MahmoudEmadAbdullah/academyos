import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { activeFilter } from 'src/shared/utils/active-filter.util';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { City, CityDocument } from '../schemas/city.schema';
import { FindAllCitiesDto } from '../dto/find-all-cities.dto';

export const CITY_POPULATE = [{ path: 'country', select: 'name code image phonekey' }];

@Injectable()
export class FindAllCitiesService {
  constructor(
    @InjectModel(City.name) private readonly cityModel: Model<CityDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(data: FindAllCitiesDto) {
    const query: FilterQuery<CityDocument> = { deleted: false };

    if (data.country) query.country = new Types.ObjectId(data.country);
    Object.assign(query, activeFilter(data.active));
    if (data.search) query.name = { $regex: data.search, $options: 'i' };

    return this.pagination.paginate(this.cityModel, query, {
      page: data.page,
      limit: data.limit,
      sort: data.sort ?? 'name',
      populate: CITY_POPULATE,
    });
  }
}
