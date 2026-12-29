import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCurrencyByIdService } from 'src/domains/metadata/currencies/services';
import { ApiCurrencyResponse } from '../models/currency-response.model';

@Resolver()
export class CurrencyQuery {
  constructor(private readonly findCurrencyByIdService: FindCurrencyByIdService) {}

  @Query(() => ApiCurrencyResponse, { name: 'currency' })
  async currency(@Args('id', { type: () => ID }) id: string) {
    const currency = await this.findCurrencyByIdService.execute(id);
    return { success: true, message: 'تم جلب العملة', currency };
  }
}
