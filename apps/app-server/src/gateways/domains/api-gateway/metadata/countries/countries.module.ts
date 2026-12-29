import { Module } from '@nestjs/common';
import { CountriesModule } from 'src/domains/metadata/countries/countries.module';
import { CountriesQuery } from './queries/countries.query';
import { CountryQuery } from './queries/country.query';

const queries = [CountriesQuery, CountryQuery];

@Module({
  imports: [CountriesModule],
  providers: [...queries],
})
export class ApiCountriesModule {}
