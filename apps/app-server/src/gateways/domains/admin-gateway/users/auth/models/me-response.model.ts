import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AdminUser } from './admin-user.model';
import { AdminAccess } from './admin-access.model';

@ObjectType('AdminMeResponse')
export class AdminMeResponse extends BaseResponse {
  @Field(() => AdminUser) user: AdminUser;
  @Field(() => AdminAccess) admin: AdminAccess;
}
