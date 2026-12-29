import { Module } from '@nestjs/common';
import { AdminRolesModule } from 'src/domains/users/admin-auth/admin-roles/admin-roles.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminRolesQuery, AdminRoleQuery } from './queries';
import {
  CreateAdminRoleMutation,
  UpdateAdminRoleMutation,
  UpdateAdminRoleScopesMutation,
  DeleteAdminRoleMutation,
} from './mutations';

const queries = [AdminRolesQuery, AdminRoleQuery];
const mutations = [
  CreateAdminRoleMutation,
  UpdateAdminRoleMutation,
  UpdateAdminRoleScopesMutation,
  DeleteAdminRoleMutation,
];

@Module({
  imports: [AdminRolesModule, GatewaySharedModule],
  providers: [...queries, ...mutations],
})
export class AdminRolesGatewayModule {}
