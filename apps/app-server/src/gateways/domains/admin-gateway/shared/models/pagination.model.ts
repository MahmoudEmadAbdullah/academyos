import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('AdminPaginationInfo')
export class AdminPaginationInfo {
  @Field(() => Int) page: number;
  @Field(() => Int) limit: number;
  @Field(() => Int) totalItems: number;
  @Field(() => Int) totalPages: number;
  @Field(() => Boolean) hasNext: boolean;
  @Field(() => Boolean) hasPrev: boolean;
}
