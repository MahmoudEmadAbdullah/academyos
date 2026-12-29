import { forwardRef, Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminUsersModule } from '../../admin-users/admin-users.module';
import { AdminScopesModule } from '../admin-scopes/admin-scopes.module';
import { AdminRole, AdminRoleSchema } from './schemas/admin-role.schema';
import {
  FindAdminRoleByIdService,
  FindAllAdminRolesService,
  CreateAdminRoleService,
  UpdateAdminRoleService,
  UpdateAdminRoleScopesService,
  DeleteAdminRoleService,
  EnsureSuperAdminRoleService,
} from './services';

const services = [
  FindAdminRoleByIdService,
  FindAllAdminRolesService,
  CreateAdminRoleService,
  UpdateAdminRoleService,
  UpdateAdminRoleScopesService,
  DeleteAdminRoleService,
  EnsureSuperAdminRoleService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AdminRole.name, schema: AdminRoleSchema }]),
    AdminUsersModule,
    forwardRef(() => AdminScopesModule),
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class AdminRolesModule implements OnModuleInit {
  constructor(private readonly ensureSuperAdminRole: EnsureSuperAdminRoleService) {}

  async onModuleInit() {
    await this.ensureSuperAdminRole.execute();
  }
}
