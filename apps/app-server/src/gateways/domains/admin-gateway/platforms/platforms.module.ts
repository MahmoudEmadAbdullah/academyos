import { Module } from '@nestjs/common';
import { AdminDomainsGatewayModule } from './domains/domains.module';
import { AdminPlatformsGatewayModule } from './platforms/platforms.module';

@Module({ imports: [AdminPlatformsGatewayModule, AdminDomainsGatewayModule] })
export class AdminPlatformsDomainModule {}
