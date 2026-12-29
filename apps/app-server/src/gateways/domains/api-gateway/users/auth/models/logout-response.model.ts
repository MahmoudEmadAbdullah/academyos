import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiLogoutResponse')
export class ApiLogoutResponse extends BaseResponse {
  @Field(() => Int, { nullable: true, description: 'عدد الأجهزة اللي اتقفلت — في logoutAll' })
  count?: number;
}
