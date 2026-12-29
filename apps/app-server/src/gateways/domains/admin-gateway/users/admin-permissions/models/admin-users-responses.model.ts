import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';
import { AdminUser } from '../../auth/models/admin-user.model';

@ObjectType('AdminUserResponse')
export class AdminUserResponse extends BaseResponse {
  @Field(() => AdminUser) user: AdminUser;
}

@ObjectType('AdminUsersResponse')
export class AdminUsersResponse extends BaseResponse {
  @Field(() => [AdminUser]) data: AdminUser[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}
