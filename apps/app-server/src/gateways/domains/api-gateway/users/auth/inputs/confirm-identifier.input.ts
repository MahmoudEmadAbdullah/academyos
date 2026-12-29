import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString } from 'class-validator';

@InputType('ApiConfirmIdentifierInput')
export class ApiConfirmIdentifierInput {
  @Field(() => String, { description: 'الـ challenge token من addIdentifier' })
  @IsString() @IsNotEmpty()
  token: string;

  @Field(() => String)
  @IsString() @IsNotEmpty()
  otp: string;
}
