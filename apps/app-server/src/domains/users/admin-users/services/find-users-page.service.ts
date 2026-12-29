import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { cairoRangeFilter } from 'src/shared/utils/cairo-day.util';
import { User, UserDocument } from '../../users/schemas/user.schema';

export interface FindUsersPageInput {
  search?: string | null;
  from?: string | null;
  to?: string | null;
  internal?: boolean | null;
  page?: number;
  limit?: number;
}

const MAX_LIMIT = 100;
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class FindUsersPageService {
  constructor(@InjectModel(User.name) private readonly model: Model<UserDocument>) {}

  async execute(input: FindUsersPageInput) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 20)));

    const filter: FilterQuery<UserDocument> = { deleted: { $ne: true } };
    const created = cairoRangeFilter(input.from, input.to);
    if (created) filter.createdAt = created;

    if (typeof input.internal === 'boolean') filter.internal = input.internal ? true : { $ne: true };

    const search = input.search?.trim().slice(0, 80);
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ fullname: pattern }, { email: pattern }, { phone: pattern }];
    }

    const [data, totalItems] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return { data, pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
  }
}
