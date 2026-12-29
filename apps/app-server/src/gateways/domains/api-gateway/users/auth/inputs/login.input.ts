import { Field, ID, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ApiClientContextInput } from './client-context.input';
import { IdentifierType } from '@academyos/enums';

@InputType('ApiLoginInput')
export class ApiLoginInput {
  @Field(() => IdentifierType)
  @IsEnum(IdentifierType)
  type: IdentifierType;

  @Field(() => String)
  @IsString() @IsNotEmpty()
  identifier: string;

  @Field(() => String)
  @IsString() @IsNotEmpty()
  password: string;

  @Field(() => ID, { nullable: true, description: 'id الدولة — مطلوب مع رقم الهاتف' })
  @IsOptional() @IsMongoId()
  country?: string;

  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  fcmToken?: string;

  @Field(() => ApiClientContextInput)
  @ValidateNested() @Type(() => ApiClientContextInput)
  context: ApiClientContextInput;
}
