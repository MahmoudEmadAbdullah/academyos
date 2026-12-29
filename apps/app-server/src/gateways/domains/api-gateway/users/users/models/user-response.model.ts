import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiUser } from './user.model';

@ObjectType('ApiUserResponse')
export class ApiUserResponse extends BaseResponse {
  @Field(() => ApiUser) user: ApiUser;
}
