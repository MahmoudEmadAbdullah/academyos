import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('AdminHealthResponse')
export class AdminHealthResponse extends BaseResponse {
  @Field(() => String) status: string;
  @Field(() => String) timestamp: string;
}
