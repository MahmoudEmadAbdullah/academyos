import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { ApiCountry } from './country.model';

@ObjectType('ApiCountriesResponse')
export class ApiCountriesResponse extends BaseResponse {
  @Field(() => [ApiCountry]) data: ApiCountry[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}
