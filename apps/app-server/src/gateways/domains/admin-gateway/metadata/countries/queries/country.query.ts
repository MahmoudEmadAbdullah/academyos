import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminCountryResponse } from '../models/country-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CountryQuery {
  constructor(private readonly findCountryByIdService: FindCountryByIdService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminCountryResponse, { name: 'country' })
  async country(@Args('id', { type: () => ID }) id: string) {
    const country = await this.findCountryByIdService.execute(id);
    return { success: true, message: 'تم جلب الدولة', country };
  }
}
