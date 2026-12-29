import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllCitiesService } from 'src/domains/metadata/cities/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminFindAllCitiesInput } from '../inputs/find-all-cities.input';
import { AdminCitiesResponse } from '../models/city-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CitiesQuery {
  constructor(private readonly findAllCitiesService: FindAllCitiesService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminCitiesResponse, { name: 'cities' })
  async cities(@Args('input', { nullable: true }) input?: AdminFindAllCitiesInput) {
    const result = await this.findAllCitiesService.execute(input ?? {});
    return { success: true, message: 'تم جلب المدن', ...result };
  }
}
