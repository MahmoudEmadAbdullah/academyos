import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiTokens } from './tokens.model';

@ObjectType('ApiRefreshResponse')
export class ApiRefreshResponse extends BaseResponse {
  @Field(() => ApiTokens) tokens: ApiTokens;
}
