import { Module } from '@nestjs/common';
import { CountriesModule } from 'src/domains/metadata/countries/countries.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CountriesQuery, CountryQuery } from './queries';

const queries = [CountriesQuery, CountryQuery];

@Module({
  imports: [CountriesModule, GatewaySharedModule],
  providers: [...queries],
})
export class AdminCountriesGatewayModule {}
