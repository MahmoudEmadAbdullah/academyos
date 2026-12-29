import { Field, InputType } from '@nestjs/graphql';
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { AdminScope } from '@academyos/enums';

@InputType('AdminCreateRoleInput')
export class AdminCreateRoleInput {
  @Field(() => String)
  @IsString() @IsNotEmpty() @MaxLength(64)
  name: string;

  @Field(() => String, { nullable: true })
  @IsOptional() @IsString() @MaxLength(255)
  description?: string;

  @Field(() => [AdminScope], { nullable: true })
  @IsOptional() @IsArray() @IsEnum(AdminScope, { each: true })
  scopes?: AdminScope[];
}
