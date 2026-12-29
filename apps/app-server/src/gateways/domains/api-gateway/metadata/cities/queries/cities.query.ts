import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllCitiesService } from 'src/domains/metadata/cities/services';
import { ApiFindAllCitiesInput } from '../inputs/find-all-cities.input';
import { ApiCitiesResponse } from '../models/cities-response.model';

@Resolver()
export class CitiesQuery {
  constructor(private readonly findAllCitiesService: FindAllCitiesService) {}

  @Query(() => ApiCitiesResponse, { name: 'cities' })
  async cities(
    @Args('input', { nullable: true }) input?: ApiFindAllCitiesInput,
  ) {
    const result = await this.findAllCitiesService.execute(input ?? {});
    return { success: true, message: 'تم جلب المدن', ...result };
  }
}
