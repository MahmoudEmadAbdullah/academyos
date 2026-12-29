import { Field, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiHealthResponse')
export class ApiHealthResponse extends BaseResponse {
  @Field(() => String) status: string;
  @Field(() => String) timestamp: string;
}
