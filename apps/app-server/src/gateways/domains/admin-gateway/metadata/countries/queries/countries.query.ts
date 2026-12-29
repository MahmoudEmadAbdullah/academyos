import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllCountriesService } from 'src/domains/metadata/countries/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminFindAllCountriesInput } from '../inputs/find-all-countries.input';
import { AdminCountriesResponse } from '../models/country-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CountriesQuery {
  constructor(private readonly findAllCountriesService: FindAllCountriesService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminCountriesResponse, { name: 'countries' })
  async countries(@Args('input', { nullable: true }) input?: AdminFindAllCountriesInput) {
    const result = await this.findAllCountriesService.execute(input ?? {});
    return { success: true, message: 'تم جلب الدول', ...result };
  }
}
