import { Module } from '@nestjs/common';
import { CurrenciesModule } from 'src/domains/metadata/currencies/currencies.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CurrenciesQuery, CurrencyQuery } from './queries';

const queries = [CurrenciesQuery, CurrencyQuery];

@Module({
  imports: [CurrenciesModule, GatewaySharedModule],
  providers: [...queries],
})
export class AdminCurrenciesGatewayModule {}
