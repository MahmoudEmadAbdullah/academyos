import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { ApiCurrency } from './currency.model';

@ObjectType('ApiCurrenciesResponse')
export class ApiCurrenciesResponse extends BaseResponse {
  @Field(() => [ApiCurrency]) data: ApiCurrency[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}
