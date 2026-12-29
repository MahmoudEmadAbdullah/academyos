import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { AdminRole, AdminRoleDocument } from '../schemas/admin-role.schema';
import { FindAllAdminRolesDto } from '../dto/find-all-admin-roles.dto';

@Injectable()
export class FindAllAdminRolesService {
  constructor(
    @InjectModel(AdminRole.name) private readonly roleModel: Model<AdminRoleDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  execute(data: FindAllAdminRolesDto) {
    const query: FilterQuery<AdminRoleDocument> = { deleted: false };

    if (data.search?.trim()) {
      const search = data.search.trim();
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    return this.pagination.paginate(this.roleModel, query, {
      page: data.page,
      limit: data.limit,
      sort: data.sort ?? '-createdAt',
    });
  }
}
