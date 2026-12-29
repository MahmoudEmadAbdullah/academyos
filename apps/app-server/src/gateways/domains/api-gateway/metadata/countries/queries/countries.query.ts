import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllCountriesService } from 'src/domains/metadata/countries/services';
import { ApiFindAllCountriesInput } from '../inputs/find-all-countries.input';
import { ApiCountriesResponse } from '../models/countries-response.model';

@Resolver()
export class CountriesQuery {
  constructor(private readonly findAllCountriesService: FindAllCountriesService) {}

  @Query(() => ApiCountriesResponse, { name: 'countries' })
  async countries(
    @Args('input', { nullable: true }) input?: ApiFindAllCountriesInput,
  ) {
    const result = await this.findAllCountriesService.execute(input ?? {});
    return { success: true, message: 'تم جلب الدول', ...result };
  }
}
