import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiCountry } from './country.model';

@ObjectType('ApiCountryResponse')
export class ApiCountryResponse extends BaseResponse {
  @Field(() => ApiCountry) country: ApiCountry;
}
