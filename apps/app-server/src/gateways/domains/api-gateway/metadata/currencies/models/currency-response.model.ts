import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiCurrency } from './currency.model';

@ObjectType('ApiCurrencyResponse')
export class ApiCurrencyResponse extends BaseResponse {
  @Field(() => ApiCurrency) currency: ApiCurrency;
}
