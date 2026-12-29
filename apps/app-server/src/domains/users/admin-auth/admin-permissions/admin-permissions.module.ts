import { Module } from '@nestjs/common';
import { UsersModule } from '../../users/users.module';
import { AdminUsersModule } from '../../admin-users/admin-users.module';
import { AdminRolesModule } from '../admin-roles/admin-roles.module';
import { AdminScopesModule } from '../admin-scopes/admin-scopes.module';
import {
  AssignAdminRoleService,
  RevokeAdminRoleService,
  FindAllAdminUsersService,
  VerifyAdminUserService,
  FindAdminCandidateService,
} from './services';

const services = [
  AssignAdminRoleService,
  RevokeAdminRoleService,
  FindAllAdminUsersService,
  VerifyAdminUserService,
  FindAdminCandidateService,
];

@Module({
  imports: [UsersModule, AdminUsersModule, AdminRolesModule, AdminScopesModule],
  providers: [...services],
  exports: [...services],
})
export class AdminPermissionsModule {}
