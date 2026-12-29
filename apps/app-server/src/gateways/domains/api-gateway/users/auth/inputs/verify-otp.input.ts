import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString } from 'class-validator';

@InputType('ApiVerifyOtpInput')
export class ApiVerifyOtpInput {
  @Field(() => String, { description: 'الـ challenge token من checkIdentifier / addIdentifier' })
  @IsString() @IsNotEmpty()
  token: string;

  @Field(() => String)
  @IsString() @IsNotEmpty()
  otp: string;
}
