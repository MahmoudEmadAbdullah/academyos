import { Field, ID, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { AdminClientContextInput } from './client-context.input';
import { IdentifierType } from '@academyos/enums';

@InputType('AdminLoginInput')
export class AdminLoginInput {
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

  @Field(() => AdminClientContextInput)
  @ValidateNested() @Type(() => AdminClientContextInput)
  context: AdminClientContextInput;
}
