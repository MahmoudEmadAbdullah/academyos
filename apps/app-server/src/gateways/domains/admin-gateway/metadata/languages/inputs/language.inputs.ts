import { Field, InputType, Int } from '@nestjs/graphql';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';

@InputType('AdminFindAllLanguagesInput')
export class AdminFindAllLanguagesInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() search?: string;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean;
}

@InputType('AdminCreateLanguageInput')
export class AdminCreateLanguageInput {
  @Field(() => String) @IsString() @Matches(/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i) code: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(64) title: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(64) nativeName: string;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() rtl?: boolean;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) displayOrder?: number;
}

@InputType('AdminUpdateLanguageInput')
export class AdminUpdateLanguageInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(64) title?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(64) nativeName?: string;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() rtl?: boolean;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() active?: boolean;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(0) displayOrder?: number;
}
