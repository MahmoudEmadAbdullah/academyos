import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformRolesModule } from '../platform-roles/platform-roles.module';
import { PlatformPermission, PlatformPermissionSchema } from './schemas/platform-permission.schema';
import {
  CreateOwnerPermissionService,
  FindUserPlatformPermissionService,
  FindAcceptedPlatformIdsByUserService,
  ResolvePlatformActionsService,
  HasPlatformActionService,
  FindPlatformMembersService,
  CountPlatformMembersService,
  InviteMemberService,
  AcceptInvitationService,
  ChangeMemberRoleService,
  RemoveMemberService,
  RemovePlatformPermissionsService,
} from './services';

const services = [
  CreateOwnerPermissionService,
  FindUserPlatformPermissionService,
  FindAcceptedPlatformIdsByUserService,
  ResolvePlatformActionsService,
  HasPlatformActionService,
  FindPlatformMembersService,
  CountPlatformMembersService,
  InviteMemberService,
  AcceptInvitationService,
  ChangeMemberRoleService,
  RemoveMemberService,
  RemovePlatformPermissionsService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PlatformPermission.name, schema: PlatformPermissionSchema }]),
    PlatformRolesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformPermissionsModule {}
