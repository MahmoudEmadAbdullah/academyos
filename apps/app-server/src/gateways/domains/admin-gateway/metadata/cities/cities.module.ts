import { Module } from '@nestjs/common';
import { CitiesModule } from 'src/domains/metadata/cities/cities.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CitiesQuery, CityQuery, CitiesByCountryQuery } from './queries';

const queries = [CitiesQuery, CityQuery, CitiesByCountryQuery];

@Module({
  imports: [CitiesModule, GatewaySharedModule],
  providers: [...queries],
})
export class AdminCitiesGatewayModule {}
