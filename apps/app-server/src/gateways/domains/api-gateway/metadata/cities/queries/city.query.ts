import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCityByIdService } from 'src/domains/metadata/cities/services';
import { ApiCityResponse } from '../models/city-response.model';

@Resolver()
export class CityQuery {
  constructor(private readonly findCityByIdService: FindCityByIdService) {}

  @Query(() => ApiCityResponse, { name: 'city' })
  async city(@Args('id', { type: () => ID }) id: string) {
    const city = await this.findCityByIdService.execute(id);
    return { success: true, message: 'تم جلب المدينة', city };
  }
}
