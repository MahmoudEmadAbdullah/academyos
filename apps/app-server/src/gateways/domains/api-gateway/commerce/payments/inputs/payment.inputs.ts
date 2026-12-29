import { Field, ID, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

@InputType('ApiSettingValueInput')
export class ApiSettingValueInput {
  @Field(() => String) @IsString() @MaxLength(64) key: string;
  @Field(() => String, { description: 'سرّي فاضي = سيب القديم' }) @IsString() @MaxLength(4000) value: string;
}

@InputType('ApiConfigurePaymentInput')
export class ApiConfigurePaymentInput {
  @Field(() => ID) @IsString() installation: string;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(60)
  label?: string | null;

  @Field(() => [ApiSettingValueInput])
  @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => ApiSettingValueInput)
  values: ApiSettingValueInput[];
}
