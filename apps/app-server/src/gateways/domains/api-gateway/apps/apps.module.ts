import { Module } from '@nestjs/common';
import { AppsDomainModule } from 'src/domains/apps/apps.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AppsResolver } from './apps.resolver';
import { MeetingsResolver } from './meetings.resolver';

@Module({
  imports: [AppsDomainModule, GatewaySharedModule],
  providers: [AppsResolver, MeetingsResolver],
})
export class ApiAppsDomainModule {}
