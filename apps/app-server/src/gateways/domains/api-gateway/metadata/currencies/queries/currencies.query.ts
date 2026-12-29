import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllCurrenciesService } from 'src/domains/metadata/currencies/services';
import { ApiFindAllCurrenciesInput } from '../inputs/find-all-currencies.input';
import { ApiCurrenciesResponse } from '../models/currencies-response.model';

@Resolver()
export class CurrenciesQuery {
  constructor(private readonly findAllCurrenciesService: FindAllCurrenciesService) {}

  @Query(() => ApiCurrenciesResponse, { name: 'currencies' })
  async currencies(
    @Args('input', { nullable: true }) input?: ApiFindAllCurrenciesInput,
  ) {
    const result = await this.findAllCurrenciesService.execute(input ?? {});
    return { success: true, message: 'تم جلب العملات', ...result };
  }
}
