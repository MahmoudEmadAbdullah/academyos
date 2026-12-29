import { Module } from '@nestjs/common';
import { AdminPermissionsModule } from 'src/domains/users/admin-auth/admin-permissions/admin-permissions.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminCandidateQuery, AdminUsersQuery } from './queries';
import { AssignAdminRoleMutation, RevokeAdminRoleMutation } from './mutations';

const queries = [AdminUsersQuery, AdminCandidateQuery];
const mutations = [AssignAdminRoleMutation, RevokeAdminRoleMutation];

@Module({
  imports: [AdminPermissionsModule, GatewaySharedModule],
  providers: [...queries, ...mutations],
})
export class AdminPermissionsGatewayModule {}
