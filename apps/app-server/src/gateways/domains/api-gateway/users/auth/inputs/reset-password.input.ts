import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

@InputType('ApiResetPasswordInput')
export class ApiResetPasswordInput {
  @Field(() => String, { description: 'الـ verified token من verifyOtp' }) @IsString() @IsNotEmpty() token: string;
  @Field(() => String) @IsString() @MinLength(6) password: string;
}
