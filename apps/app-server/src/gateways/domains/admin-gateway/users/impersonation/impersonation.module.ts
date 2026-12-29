import { Module } from '@nestjs/common';
import { AdminPlatformsModule } from 'src/domains/platforms/admin-platforms/admin-platforms.module';
import { AdminImpersonationModule } from 'src/domains/users/admin-auth/admin-impersonation/admin-impersonation.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminImpersonationResolver } from './impersonation.resolver';

@Module({
  imports: [AdminImpersonationModule, AdminPlatformsModule, GatewaySharedModule],
  providers: [AdminImpersonationResolver],
})
export class AdminImpersonationGatewayModule {}
