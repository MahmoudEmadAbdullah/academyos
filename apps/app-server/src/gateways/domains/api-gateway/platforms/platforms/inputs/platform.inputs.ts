import { Field, ID, InputType } from '@nestjs/graphql';
import { IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

@InputType('ApiCreatePlatformInput')
export class ApiCreatePlatformInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @Field(() => String) @IsString() @IsNotEmpty() subdomain: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() country?: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() currency?: string;
  @Field(() => String, { nullable: true, description: 'كود اللغة الافتراضية — default ar' }) @IsOptional() @IsString() locale?: string;
}

@InputType('ApiUpdatePlatformInput')
export class ApiUpdatePlatformInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(120) name?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() country?: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() currency?: string;
}
