import { Module } from '@nestjs/common';
import { AdminBillingModule } from 'src/domains/billing/admin-billing/admin-billing.module';
import { AdminPlatformsModule } from 'src/domains/platforms/admin-platforms/admin-platforms.module';
import { AdminUsersModule } from 'src/domains/users/admin-users/admin-users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminUsersListResolver } from './users.resolver';

@Module({
  imports: [AdminUsersModule, AdminPlatformsModule, AdminBillingModule, GatewaySharedModule],
  providers: [AdminUsersListResolver],
})
export class AdminUsersListGatewayModule {}
