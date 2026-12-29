import { Module } from '@nestjs/common';
import { InstructorsModule } from 'src/domains/courses/instructors/instructors.module';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { StorefrontCacheModule } from 'src/domains/themes/storefront-cache/storefront-cache.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { ClassScheduleModule } from 'src/domains/courses/schedule/schedule.module';
import { InstructorsResolver } from './resolvers/instructors.resolver';

@Module({
  imports: [InstructorsModule, ClassScheduleModule, PlatformResolverModule, RenderModule, StorefrontCacheModule, GatewaySharedModule],
  providers: [InstructorsResolver],
})
export class ApiInstructorsModule {}
