import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';
import { AdminCity } from './city.model';

@ObjectType('AdminCityResponse')
export class AdminCityResponse extends BaseResponse {
  @Field(() => AdminCity) city: AdminCity;
}

@ObjectType('AdminCitiesResponse')
export class AdminCitiesResponse extends BaseResponse {
  @Field(() => [AdminCity]) data: AdminCity[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}

@ObjectType('AdminCityListResponse')
export class AdminCityListResponse extends BaseResponse {
  @Field(() => [AdminCity]) data: AdminCity[];
}
