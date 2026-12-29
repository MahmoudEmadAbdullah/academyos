import { Module } from '@nestjs/common';
import { CountriesModule } from './countries/countries.module';
import { CitiesModule } from './cities/cities.module';
import { CurrenciesModule } from './currencies/currencies.module';
import { LanguagesModule } from './languages/languages.module';

@Module({
  imports: [CountriesModule, CitiesModule, CurrenciesModule, LanguagesModule],
  exports: [CountriesModule, CitiesModule, CurrenciesModule, LanguagesModule],
})
export class MetadataDomainModule {}
