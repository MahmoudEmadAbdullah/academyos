import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { City, CitySchema } from './schemas/city.schema';
import {
  FindAllCitiesService,
  FindCityByIdService,
  FindCitiesByCountryService,
  FindCitiesByIdsService,
} from './services';

const services = [
  FindAllCitiesService,
  FindCityByIdService,
  FindCitiesByCountryService,
  FindCitiesByIdsService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: City.name, schema: CitySchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class CitiesModule {}
