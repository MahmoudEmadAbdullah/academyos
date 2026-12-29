import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ResponseInterceptor } from './shared/interceptors/response.interceptor';
import { AllExceptionsFilter } from './shared/filters/all-exceptions.filter';
import { DomainsModule } from './domains/domains.module';
import { InfraModule } from './infra/infra.module';
import { GatewaysModule } from './gateways/gateways.module';
import configuration from './shared/config/configuration';
import { HelpersModule } from './shared/helpers/helpers.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    HelpersModule,
    InfraModule,
    DomainsModule,
    GatewaysModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
