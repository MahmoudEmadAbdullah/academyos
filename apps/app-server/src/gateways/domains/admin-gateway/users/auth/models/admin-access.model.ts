import { Field, ID, ObjectType } from '@nestjs/graphql';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminAccess')
export class AdminAccess {
  @Field(() => ID) roleId: string;
  @Field(() => String) roleName: string;
  @Field(() => Boolean) isSuperAdmin: boolean;
  @Field(() => [AdminScope]) scopes: AdminScope[];
}
