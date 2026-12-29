import { Field, ID, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

@InputType('ApiAddPlatformLanguageInput')
export class ApiAddPlatformLanguageInput {
  @Field(() => ID) @IsString() language: string;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() isDefault?: boolean;
}

@InputType('ApiTogglePlatformLanguageInput')
export class ApiTogglePlatformLanguageInput {
  @Field(() => ID) @IsString() platformLanguage: string;
  @Field(() => Boolean) @IsBoolean() published: boolean;
}
