import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiCity } from './city.model';

@ObjectType('ApiCityResponse')
export class ApiCityResponse extends BaseResponse {
  @Field(() => ApiCity) city: ApiCity;
}

@ObjectType('ApiCityListResponse')
export class ApiCityListResponse extends BaseResponse {
  @Field(() => [ApiCity]) data: ApiCity[];
}
