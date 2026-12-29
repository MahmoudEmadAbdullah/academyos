import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCityByIdService } from 'src/domains/metadata/cities/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminCityResponse } from '../models/city-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CityQuery {
  constructor(private readonly findCityByIdService: FindCityByIdService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminCityResponse, { name: 'city' })
  async city(@Args('id', { type: () => ID }) id: string) {
    const city = await this.findCityByIdService.execute(id);
    return { success: true, message: 'تم جلب المدينة', city };
  }
}
