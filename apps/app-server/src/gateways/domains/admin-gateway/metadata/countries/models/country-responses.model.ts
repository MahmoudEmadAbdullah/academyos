import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminPaginationInfo } from '../../../shared/models/pagination.model';
import { AdminCountry } from './country.model';

@ObjectType('AdminCountryResponse')
export class AdminCountryResponse extends BaseResponse {
  @Field(() => AdminCountry) country: AdminCountry;
}

@ObjectType('AdminCountriesResponse')
export class AdminCountriesResponse extends BaseResponse {
  @Field(() => [AdminCountry]) data: AdminCountry[];
  @Field(() => AdminPaginationInfo) pagination: AdminPaginationInfo;
}
