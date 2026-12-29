import { Module } from '@nestjs/common';
import { AdminCountriesGatewayModule } from './countries/countries.module';
import { AdminCitiesGatewayModule } from './cities/cities.module';
import { AdminCurrenciesGatewayModule } from './currencies/currencies.module';
import { AdminLanguagesGatewayModule } from './languages/languages.module';

@Module({
  imports: [
    AdminCountriesGatewayModule,
    AdminCitiesGatewayModule,
    AdminCurrenciesGatewayModule,
    AdminLanguagesGatewayModule,
  ],
})
export class AdminMetadataDomainModule {}
