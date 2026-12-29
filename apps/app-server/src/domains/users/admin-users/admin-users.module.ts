import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import {
  SetUserAdminRoleService,
  FindAdminUsersService,
  CountUsersByAdminRoleService,
  ClearAdminRoleFromUsersService,
  FindUsersPageService,
  SummarizeUserAttributionService,
  SetUserInternalService,
} from './services';

const services = [
  SetUserAdminRoleService,
  FindAdminUsersService,
  CountUsersByAdminRoleService,
  ClearAdminRoleFromUsersService,
  FindUsersPageService,
  SummarizeUserAttributionService,
  SetUserInternalService,
];

@Module({
  imports: [UsersModule],
  providers: [...services],
  exports: [...services],
})
export class AdminUsersModule {}
