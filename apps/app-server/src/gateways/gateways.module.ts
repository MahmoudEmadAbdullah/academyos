import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { RecordOperationInterceptor } from './shared/interceptors/record-operation.interceptor';
import { GatewaySharedModule } from './shared/gateway-shared.module';
import { gatewayImports } from './gateway-graphql.module';
import { RestGatewayModule } from './domains/rest-gateway/rest-gateway.module';

@Module({
  imports: [GatewaySharedModule, ...gatewayImports(), RestGatewayModule],
  providers: [{ provide: APP_INTERCEPTOR, useClass: RecordOperationInterceptor }],
})
export class GatewaysModule {}
