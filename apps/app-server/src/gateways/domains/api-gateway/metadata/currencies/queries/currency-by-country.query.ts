import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCurrencyByCountryService } from 'src/domains/metadata/currencies/services';
import { ApiCurrencyResponse } from '../models/currency-response.model';

@Resolver()
export class CurrencyByCountryQuery {
  constructor(private readonly findCurrencyByCountryService: FindCurrencyByCountryService) {}

  @Query(() => ApiCurrencyResponse, { name: 'currencyByCountry' })
  async currencyByCountry(@Args('country', { type: () => ID }) country: string) {
    const currency = await this.findCurrencyByCountryService.execute(country);
    return { success: true, message: 'تم جلب العملة', currency };
  }
}
