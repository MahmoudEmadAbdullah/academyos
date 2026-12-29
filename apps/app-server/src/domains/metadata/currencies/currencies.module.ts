import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Currency, CurrencySchema } from './schemas/currency.schema';
import { CountriesModule } from '../countries/countries.module';
import {
  FindAllCurrenciesService,
  FindCurrencyByIdService,
  FindCurrencyByCountryService,
  FindCurrenciesByIdsService,
} from './services';

const services = [
  FindAllCurrenciesService,
  FindCurrencyByIdService,
  FindCurrencyByCountryService,
  FindCurrenciesByIdsService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Currency.name, schema: CurrencySchema }]),
    CountriesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class CurrenciesModule {}
