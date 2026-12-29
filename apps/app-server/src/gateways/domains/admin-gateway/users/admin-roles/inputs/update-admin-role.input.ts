import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

@InputType('AdminUpdateRoleInput')
export class AdminUpdateRoleInput {
  @Field(() => String, { nullable: true })
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(64)
  name?: string;

  @Field(() => String, { nullable: true })
  @IsOptional() @IsString() @MaxLength(255)
  description?: string;
}
