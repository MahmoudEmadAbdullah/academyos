import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminUser } from './admin-user.model';
import { AdminAccess } from './admin-access.model';
import { AdminTokens } from './tokens.model';
import { AdminSessionSummary } from './session-summary.model';

@ObjectType('AdminAuthResponse')
export class AdminAuthResponse extends BaseResponse {
  @Field(() => AdminUser) user: AdminUser;
  @Field(() => AdminAccess) admin: AdminAccess;
  @Field(() => AdminTokens) tokens: AdminTokens;
  @Field(() => AdminSessionSummary) session: AdminSessionSummary;
}
