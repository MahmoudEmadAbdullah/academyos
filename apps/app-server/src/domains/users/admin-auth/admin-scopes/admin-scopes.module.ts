import { forwardRef, Module } from '@nestjs/common';
import { UsersModule } from '../../users/users.module';
import { AdminRolesModule } from '../admin-roles/admin-roles.module';
import {
  FindAllAdminScopesService,
  ValidateAdminScopesService,
  ResolveAdminScopesService,
  HasAdminScopeService,
} from './services';

const services = [
  FindAllAdminScopesService,
  ValidateAdminScopesService,
  ResolveAdminScopesService,
  HasAdminScopeService,
];

@Module({
  imports: [UsersModule, forwardRef(() => AdminRolesModule)],
  providers: [...services],
  exports: [...services],
})
export class AdminScopesModule {}
