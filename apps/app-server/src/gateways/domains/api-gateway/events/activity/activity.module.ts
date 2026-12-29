import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { UsersModule } from 'src/domains/users/users/users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { OverviewActivityQuery } from './queries/overview-activity.query';
import { PlatformEventsQuery } from './queries/platform-events.query';
import { OperationAreaService } from './utils/operation-area.service';

@Module({
  imports: [GatewaySharedModule, UsersModule, DiscoveryModule],
  providers: [PlatformEventsQuery, OverviewActivityQuery, OperationAreaService],
})
export class ApiActivityModule {}
