import { Field, InputType } from '@nestjs/graphql';
import { IsArray, IsEnum } from 'class-validator';
import { AdminScope } from '@academyos/enums';

@InputType('AdminUpdateRoleScopesInput')
export class AdminUpdateRoleScopesInput {
  @Field(() => [AdminScope], { description: 'بتستبدل القائمة كلها' })
  @IsArray() @IsEnum(AdminScope, { each: true })
  scopes: AdminScope[];
}
