import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCitiesByCountryService } from 'src/domains/metadata/cities/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminCityListResponse } from '../models/city-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CitiesByCountryQuery {
  constructor(private readonly findCitiesByCountryService: FindCitiesByCountryService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminCityListResponse, { name: 'citiesByCountry', description: 'المدن النشطة لدولة — بدون pagination' })
  async citiesByCountry(@Args('country', { type: () => ID }) country: string) {
    const cities = await this.findCitiesByCountryService.execute(country);
    return {
      success: true,
      message: 'تم جلب المدن',
      data: cities.map((city) => ({ ...city.toObject(), country: null })),
    };
  }
}
