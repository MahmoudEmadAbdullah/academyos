import { Module } from '@nestjs/common';
import { ApiCountriesModule } from './countries/countries.module';
import { ApiCitiesModule } from './cities/cities.module';
import { ApiCurrenciesModule } from './currencies/currencies.module';
import { ApiLanguagesModule } from './languages/languages.module';

@Module({
  imports: [ApiCountriesModule, ApiCitiesModule, ApiCurrenciesModule, ApiLanguagesModule],
})
export class ApiMetadataDomainModule {}
