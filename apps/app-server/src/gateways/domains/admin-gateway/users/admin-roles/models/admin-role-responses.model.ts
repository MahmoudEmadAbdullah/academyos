import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';
import { AdminRoleModel } from '../../auth/models/admin-role.model';

@ObjectType('AdminRoleResponse')
export class AdminRoleResponse extends BaseResponse {
  @Field(() => AdminRoleModel) role: AdminRoleModel;
}

@ObjectType('AdminRolesResponse')
export class AdminRolesResponse extends BaseResponse {
  @Field(() => [AdminRoleModel]) data: AdminRoleModel[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminDeleteRoleResponse')
export class AdminDeleteRoleResponse extends BaseResponse {
  @Field(() => Int, { description: 'عدد المستخدمين اللي اتشال منهم الدور' }) affectedUsers: number;
}
