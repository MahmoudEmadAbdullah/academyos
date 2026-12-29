import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCitiesByCountryService } from 'src/domains/metadata/cities/services';
import { ApiCityListResponse } from '../models/city-response.model';

@Resolver()
export class CitiesByCountryQuery {
  constructor(private readonly findCitiesByCountryService: FindCitiesByCountryService) {}

  @Query(() => ApiCityListResponse, { name: 'citiesByCountry', description: 'كل المدن النشطة لدولة — بدون pagination' })
  async citiesByCountry(@Args('country', { type: () => ID }) country: string) {
    const cities = await this.findCitiesByCountryService.execute(country);
    return {
      success: true,
      message: 'تم جلب المدن',
      data: cities.map((city) => ({ ...city.toObject(), country: null })),
    };
  }
}
