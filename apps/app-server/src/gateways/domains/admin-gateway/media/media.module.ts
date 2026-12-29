import { Module } from '@nestjs/common';
import { AdminMediaModule } from 'src/domains/media/admin-media/admin-media.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { AdminMediaOverviewResolver } from './media-overview.resolver';

@Module({
  imports: [AdminMediaModule, GatewaySharedModule],
  providers: [AdminMediaOverviewResolver],
})
export class AdminMediaDomainModule {}
