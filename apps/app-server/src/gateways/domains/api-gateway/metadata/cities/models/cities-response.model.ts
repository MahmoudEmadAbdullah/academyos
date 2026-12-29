import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { ApiCity } from './city.model';

@ObjectType('ApiCitiesResponse')
export class ApiCitiesResponse extends BaseResponse {
  @Field(() => [ApiCity]) data: ApiCity[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}
