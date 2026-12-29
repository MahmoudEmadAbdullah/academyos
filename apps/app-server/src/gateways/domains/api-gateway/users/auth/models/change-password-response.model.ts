import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiChangePasswordResponse')
export class ApiChangePasswordResponse extends BaseResponse {
  @Field(() => Int, { description: 'الجلسات التانية اللي اتقفلت — الحالية فضلت' }) revokedSessions: number;
}
