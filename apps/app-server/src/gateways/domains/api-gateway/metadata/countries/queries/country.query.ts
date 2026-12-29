import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { ApiCountryResponse } from '../models/country-response.model';

@Resolver()
export class CountryQuery {
  constructor(private readonly findCountryByIdService: FindCountryByIdService) {}

  @Query(() => ApiCountryResponse, { name: 'country' })
  async country(@Args('id', { type: () => ID }) id: string) {
    const country = await this.findCountryByIdService.execute(id);
    return { success: true, message: 'تم جلب الدولة', country };
  }
}
