import { Module } from '@nestjs/common';
import { PlatformDomainsModule } from 'src/domains/platforms/platform-domains/platform-domains.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformDomainsQuery } from './queries/platform-domains.query';
import {
  AddPlatformDomainMutation,
  VerifyPlatformDomainMutation,
  SetPrimaryPlatformDomainMutation,
  TogglePlatformDomainMutation,
  RemovePlatformDomainMutation,
} from './mutations/platform-domain.mutations';

const queries = [PlatformDomainsQuery];
const mutations = [
  AddPlatformDomainMutation,
  VerifyPlatformDomainMutation,
  SetPrimaryPlatformDomainMutation,
  TogglePlatformDomainMutation,
  RemovePlatformDomainMutation,
];

@Module({
  imports: [PlatformDomainsModule, GatewaySharedModule],
  providers: [...queries, ...mutations],
})
export class ApiPlatformDomainsModule {}
