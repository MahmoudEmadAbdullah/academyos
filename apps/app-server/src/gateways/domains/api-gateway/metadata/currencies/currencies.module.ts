import { Module } from '@nestjs/common';
import { CurrenciesModule } from 'src/domains/metadata/currencies/currencies.module';
import { CurrenciesQuery } from './queries/currencies.query';
import { CurrencyQuery } from './queries/currency.query';
import { CurrencyByCountryQuery } from './queries/currency-by-country.query';

const queries = [CurrenciesQuery, CurrencyQuery, CurrencyByCountryQuery];

@Module({
  imports: [CurrenciesModule],
  providers: [...queries],
})
export class ApiCurrenciesModule {}
