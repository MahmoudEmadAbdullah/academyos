import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiVerifyOtpResponse')
export class ApiVerifyOtpResponse extends BaseResponse {
  @Field(() => String, { description: 'verified token — بيفتح register' })
  token: string;
}
