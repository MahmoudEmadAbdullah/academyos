import { Module } from '@nestjs/common';
import { AdminAssistantModule } from 'src/domains/assistant/admin-assistant/admin-assistant.module';
import { AdminPlatformsModule } from 'src/domains/platforms/admin-platforms/admin-platforms.module';
import { AdminPermissionsModule } from 'src/domains/users/admin-auth/admin-permissions/admin-permissions.module';
import { AdminUsersModule } from 'src/domains/users/admin-users/admin-users.module';
import { UsersModule } from 'src/domains/users/users/users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminAtlasResolver } from './atlas.resolver';

@Module({
  imports: [AdminAssistantModule, AdminPlatformsModule, AdminPermissionsModule, AdminUsersModule, UsersModule, GatewaySharedModule],
  providers: [AdminAtlasResolver],
})
export class AdminAssistantDomainModule {}
