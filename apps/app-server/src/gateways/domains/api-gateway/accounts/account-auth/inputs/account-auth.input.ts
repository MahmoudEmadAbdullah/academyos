import { Field, ID, InputType } from '@nestjs/graphql';
import { IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { ApiClientContextInput } from '../../../users/auth/inputs/client-context.input';

@InputType('ApiStartStudentAuthInput')
export class ApiStartStudentAuthInput {
  @Field(() => String) @IsString() host: string;

  @Field(() => String) @IsEmail({}, { message: 'البريد الإلكتروني غير صالح' })
  email: string;
}

@InputType('ApiCompleteStudentAuthInput')
export class ApiCompleteStudentAuthInput {
  @Field(() => String) @IsString() host: string;

  @Field(() => ID) @IsString() otpId: string;

  @Field(() => String) @IsString() @Length(4, 8) code: string;

  @Field(() => String, {
    nullable: true,
    description: 'اسم الطالب — بيتاخد وقت أول تسجيل بس',
  })
  @IsOptional() @IsString() @MaxLength(60)
  fullname?: string;

  @Field(() => ApiClientContextInput, { nullable: true })
  @IsOptional()
  context?: ApiClientContextInput;
}

@InputType('ApiUpdateStudentPhoneInput')
export class ApiUpdateStudentPhoneInput {
  @Field(() => String) @IsString() host: string;

  @Field(() => String) @IsString() @MaxLength(20) phone: string;
}
