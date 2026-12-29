import { Module } from '@nestjs/common';
import { AdminCommunityModule } from 'src/domains/community/admin-community/admin-community.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminCommunityResolver } from './community.resolver';

@Module({
  imports: [GatewaySharedModule, AdminCommunityModule],
  providers: [AdminCommunityResolver],
})
export class AdminCommunityDomainModule {}
