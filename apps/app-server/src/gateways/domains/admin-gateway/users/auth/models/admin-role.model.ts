import { Field, ID, ObjectType } from '@nestjs/graphql';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminRole')
export class AdminRoleModel {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) name: string;
  @Field(() => String) description: string;
  @Field(() => [AdminScope]) scopes: AdminScope[];
  @Field(() => Date, { nullable: true }) createdAt?: Date;
  @Field(() => Date, { nullable: true }) updatedAt?: Date;
}
