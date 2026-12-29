import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString } from 'class-validator';

@InputType('ApiResendOtpInput')
export class ApiResendOtpInput {
  @Field(() => String)
  @IsString() @IsNotEmpty()
  token: string;
}
