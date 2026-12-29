import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';
import { AdminCurrency } from './currency.model';

@ObjectType('AdminCurrencyResponse')
export class AdminCurrencyResponse extends BaseResponse {
  @Field(() => AdminCurrency) currency: AdminCurrency;
}

@ObjectType('AdminCurrenciesResponse')
export class AdminCurrenciesResponse extends BaseResponse {
  @Field(() => [AdminCurrency]) data: AdminCurrency[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}
