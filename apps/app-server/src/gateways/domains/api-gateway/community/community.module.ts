import { Module } from '@nestjs/common';
import { CommunityModule } from 'src/domains/community/community/community.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CommunityResolver } from './community.resolver';

@Module({
  imports: [GatewaySharedModule, CommunityModule],
  providers: [CommunityResolver],
})
export class ApiCommunityDomainModule {}
