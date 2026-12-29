import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiUser } from '../../users/models/user.model';
import { ApiTokens } from './tokens.model';
import { ApiSessionSummary } from './session-summary.model';

@ObjectType('ApiAuthResponse')
export class ApiAuthResponse extends BaseResponse {
  @Field(() => ApiUser) user: ApiUser;
  @Field(() => ApiTokens) tokens: ApiTokens;
  @Field(() => ApiSessionSummary) session: ApiSessionSummary;
}
