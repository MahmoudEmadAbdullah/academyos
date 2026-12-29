import { Field, ObjectType } from '@nestjs/graphql';
import { AdminScope } from '@academyos/enums';

@ObjectType('AdminScopeEntry')
export class AdminScopeEntryModel {
  @Field(() => AdminScope) scope: AdminScope;
  @Field(() => String) description: string;
}

@ObjectType('AdminScopeDomain')
export class AdminScopeDomainModel {
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true }) description?: string;
  @Field(() => [AdminScopeEntryModel]) scopes: AdminScopeEntryModel[];
}

@ObjectType('AdminScopeGroup')
export class AdminScopeGroupModel {
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true }) description?: string;
  @Field(() => [AdminScopeDomainModel]) domains: AdminScopeDomainModel[];
}
