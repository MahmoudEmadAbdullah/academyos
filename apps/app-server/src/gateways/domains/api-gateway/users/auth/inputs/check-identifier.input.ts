import { Field, ID, InputType } from '@nestjs/graphql';
import { IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { IdentifierType } from '@academyos/enums';

@InputType('ApiCheckIdentifierInput')
export class ApiCheckIdentifierInput {
  @Field(() => IdentifierType)
  @IsEnum(IdentifierType)
  type: IdentifierType;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @Field(() => ID, { nullable: true, description: 'id الدولة — مطلوب مع رقم الهاتف' })
  @IsOptional()
  @IsMongoId()
  country?: string;
}
