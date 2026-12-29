import { Module } from '@nestjs/common';
import { PlatformsModule } from 'src/domains/platforms/platforms/platforms.module';
import { PlatformRolesModule } from 'src/domains/platforms/platform-roles/platform-roles.module';
import { PlatformThemesModule } from 'src/domains/themes/platform-themes/platform-themes.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { OrdersModule } from 'src/domains/commerce/orders/orders.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { MyPlatformsQuery } from './queries/my-platforms.query';
import { PlatformQuery } from './queries/platform.query';
import { CheckSubdomainQuery } from './queries/check-subdomain.query';
import { PlatformActionsQuery } from './queries/platform-actions.query';
import { ResolvePlatformQuery } from './queries/resolve-platform.query';
import { CreatePlatformMutation } from './mutations/create-platform.mutation';
import { UpdatePlatformMutation } from './mutations/update-platform.mutation';
import { UpdatePlatformSubdomainMutation } from './mutations/update-platform-subdomain.mutation';
import { UpdatePlatformLogoMutation } from './mutations/update-platform-logo.mutation';
import { DeletePlatformMutation } from './mutations/delete-platform.mutation';

const queries = [MyPlatformsQuery, PlatformQuery, CheckSubdomainQuery, PlatformActionsQuery, ResolvePlatformQuery];
const mutations = [
  CreatePlatformMutation,
  UpdatePlatformMutation,
  UpdatePlatformSubdomainMutation,
  UpdatePlatformLogoMutation,
  DeletePlatformMutation,
];

@Module({
  imports: [
    PlatformsModule,
    PlatformRolesModule,
    PlatformResolverModule,
    PlatformThemesModule,
    PlatformAccountsModule,
    CoursesModule,
    OrdersModule,
    GatewaySharedModule,
    StorefrontCacheModule,
  ],
  providers: [...queries, ...mutations],
})
export class ApiPlatformsModule {}
