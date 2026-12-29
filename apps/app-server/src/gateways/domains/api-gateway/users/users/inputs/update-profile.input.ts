import { Field, ID, InputType } from '@nestjs/graphql';
import { IsDate, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { DateOnlyScalar } from 'src/gateways/shared/scalars/date-only.scalar';
import { Gender, Language } from '@academyos/enums';

@InputType('ApiUpdateProfileInput')
export class ApiUpdateProfileInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(120) fullname?: string;
  @Field(() => Gender, { nullable: true }) @IsOptional() @IsEnum(Gender) gender?: Gender;
  @Field(() => DateOnlyScalar, { nullable: true }) @IsOptional() @IsDate() dateOfBirth?: Date;
  @Field(() => Language, { nullable: true }) @IsOptional() @IsEnum(Language) language?: Language;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() country?: string;
}
