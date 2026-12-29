import { Module } from '@nestjs/common';
import { AdminPlatformsModule } from 'src/domains/platforms/admin-platforms/admin-platforms.module';
import { PlatformDomainsModule } from 'src/domains/platforms/platform-domains/platform-domains.module';
import { PlatformPermissionsModule } from 'src/domains/platforms/platform-permissions/platform-permissions.module';
import { PlatformLanguagesModule } from 'src/domains/platforms/platform-languages/platform-languages.module';
import { AdminBillingModule } from 'src/domains/billing/admin-billing/admin-billing.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import {
  PlatformsQuery,
  PlatformQuery,
  PlatformDomainsQuery,
  PlatformMembersQuery,
  PlatformLanguagesQuery,
  PlatformMediaUsageQuery,
} from './queries/platforms.queries';
import { SetPlatformInternalMutation, SetPlatformStatusMutation } from './mutations/set-platform-status.mutation';

const queries = [PlatformsQuery, PlatformQuery, PlatformDomainsQuery, PlatformMembersQuery, PlatformLanguagesQuery, PlatformMediaUsageQuery];
const mutations = [SetPlatformStatusMutation, SetPlatformInternalMutation];

@Module({
  imports: [
    AdminPlatformsModule,
    PlatformDomainsModule,
    PlatformPermissionsModule,
    PlatformLanguagesModule,
    MediaModule,
    AdminBillingModule,
    GatewaySharedModule,
  ],
  providers: [...queries, ...mutations],
})
export class AdminPlatformsGatewayModule {}
