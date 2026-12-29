import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindAllCurrenciesService } from 'src/domains/metadata/currencies/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminFindAllCurrenciesInput } from '../inputs/find-all-currencies.input';
import { AdminCurrenciesResponse } from '../models/currency-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CurrenciesQuery {
  constructor(private readonly findAllCurrenciesService: FindAllCurrenciesService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminCurrenciesResponse, { name: 'currencies' })
  async currencies(@Args('input', { nullable: true }) input?: AdminFindAllCurrenciesInput) {
    const result = await this.findAllCurrenciesService.execute(input ?? {});
    return { success: true, message: 'تم جلب العملات', ...result };
  }
}
