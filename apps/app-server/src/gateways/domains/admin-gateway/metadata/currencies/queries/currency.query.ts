import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindCurrencyByIdService } from 'src/domains/metadata/currencies/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminCurrencyResponse } from '../models/currency-responses.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CurrencyQuery {
  constructor(private readonly findCurrencyByIdService: FindCurrencyByIdService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminCurrencyResponse, { name: 'currency' })
  async currency(@Args('id', { type: () => ID }) id: string) {
    const currency = await this.findCurrencyByIdService.execute(id);
    return { success: true, message: 'تم جلب العملة', currency };
  }
}
