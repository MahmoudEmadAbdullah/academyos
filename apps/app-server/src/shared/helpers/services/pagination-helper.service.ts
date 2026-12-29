import { Injectable } from '@nestjs/common';
import { FilterQuery, Model, PopulateOptions } from 'mongoose';

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sort?: string;
  select?: string;
  populate?: PopulateOptions | (PopulateOptions | string)[];
}

export interface PaginationInfo {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface Paginated<T> {
  data: T[];
  pagination: PaginationInfo;
}

@Injectable()
export class PaginationHelperService {
  buildMeta(totalItems: number, page: number, limit: number): PaginationInfo {
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return {
      page,
      limit,
      totalItems,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  async paginate<T>(
    model: Model<T>,
    query: FilterQuery<T>,
    options: PaginationOptions = {},
  ): Promise<Paginated<T>> {
    const page = Number(options.page) > 0 ? Number(options.page) : 1;
    const limit = Number(options.limit) > 0 ? Number(options.limit) : 20;
    const skip = (page - 1) * limit;

    let find = model.find(query).sort(options.sort ?? '-createdAt').skip(skip).limit(limit);
    if (options.select) find = find.select(options.select);
    if (options.populate) find = find.populate(options.populate as any);

    const [data, totalItems] = await Promise.all([
      find.exec(),
      model.countDocuments(query),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return {
      data,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }
}
