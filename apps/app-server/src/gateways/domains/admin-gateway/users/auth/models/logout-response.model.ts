import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('AdminLogoutResponse')
export class AdminLogoutResponse extends BaseResponse {
  @Field(() => Int, { nullable: true }) count?: number;
}
