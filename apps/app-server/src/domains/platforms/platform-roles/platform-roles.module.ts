import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformRole, PlatformRoleSchema } from './schemas/platform-role.schema';
import {
  FindAllPlatformActionsService,
  ValidatePlatformActionsService,
  EnsureSystemRolesService,
  FindSystemRoleByKeyService,
  FindPlatformRoleByIdService,
  FindPlatformRolesService,
  CreatePlatformRoleService,
  UpdatePlatformRoleService,
  DeletePlatformRoleService,
  CountCustomRolesService,
} from './services';

const services = [
  CountCustomRolesService,
  FindAllPlatformActionsService,
  ValidatePlatformActionsService,
  EnsureSystemRolesService,
  FindSystemRoleByKeyService,
  FindPlatformRoleByIdService,
  FindPlatformRolesService,
  CreatePlatformRoleService,
  UpdatePlatformRoleService,
  DeletePlatformRoleService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: PlatformRole.name, schema: PlatformRoleSchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformRolesModule implements OnModuleInit {
  constructor(private readonly ensureSystemRoles: EnsureSystemRolesService) {}

  async onModuleInit() {
    await this.ensureSystemRoles.execute();
  }
}
