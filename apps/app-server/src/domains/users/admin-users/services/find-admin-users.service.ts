import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { User, UserDocument } from '../../users/schemas/user.schema';

export interface FindAdminUsersInput {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  role?: string;
}

@Injectable()
export class FindAdminUsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(input: FindAdminUsersInput) {
    const query: FilterQuery<UserDocument> = { deleted: false, adminRole: { $ne: null } };

    if (input.role && Types.ObjectId.isValid(input.role)) {
      query.adminRole = new Types.ObjectId(input.role);
    }

    if (input.search?.trim()) {
      const search = input.search.trim();
      query.$or = [
        { fullname: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    return this.pagination.paginate(this.userModel, query, {
      page: input.page,
      limit: input.limit,
      sort: input.sort ?? '-createdAt',
      populate: { path: 'adminRole' },
    });
  }
}
