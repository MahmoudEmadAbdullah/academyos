import { Module } from '@nestjs/common';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { TrackEventsMutation } from './mutations/track-events.mutation';

@Module({
  imports: [GatewaySharedModule],
  providers: [TrackEventsMutation],
})
export class ApiTrackingModule {}
