import { Module } from '@nestjs/common';
import { CitiesModule } from 'src/domains/metadata/cities/cities.module';
import { CitiesQuery } from './queries/cities.query';
import { CityQuery } from './queries/city.query';
import { CitiesByCountryQuery } from './queries/cities-by-country.query';

const queries = [CitiesQuery, CityQuery, CitiesByCountryQuery];

@Module({
  imports: [CitiesModule],
  providers: [...queries],
})
export class ApiCitiesModule {}
