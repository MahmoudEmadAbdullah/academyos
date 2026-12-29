import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiResetPasswordResponse')
export class ApiResetPasswordResponse extends BaseResponse {
  @Field(() => Int, { description: 'الجلسات اللي اتقفلت' }) revokedSessions: number;
}
