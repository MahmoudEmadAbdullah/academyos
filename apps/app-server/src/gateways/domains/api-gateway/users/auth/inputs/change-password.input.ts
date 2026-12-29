import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

@InputType('ApiChangePasswordInput')
export class ApiChangePasswordInput {
  @Field(() => String) @IsString() @IsNotEmpty() currentPassword: string;
  @Field(() => String) @IsString() @MinLength(6) newPassword: string;
}
