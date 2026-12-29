import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminTokens } from './tokens.model';

@ObjectType('AdminRefreshResponse')
export class AdminRefreshResponse extends BaseResponse {
  @Field(() => AdminTokens) tokens: AdminTokens;
}
