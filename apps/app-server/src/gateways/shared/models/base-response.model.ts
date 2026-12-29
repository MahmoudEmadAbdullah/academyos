import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType({ isAbstract: true })
export abstract class BaseResponse {
  @Field(() => Boolean)
  success: boolean;

  @Field(() => String)
  message: string;
}
