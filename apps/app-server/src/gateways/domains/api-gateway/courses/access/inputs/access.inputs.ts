import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { JOIN_CODE_MAX_USES_LIMIT } from 'src/shared/constants';
import { EntitlementScope } from '@academyos/enums';

@InputType('ApiSaveStudentGroupInput')
export class ApiSaveStudentGroupInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = مجموعة جديدة' })
  @IsOptional() @IsString() group?: string;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @IsNotEmpty() @MaxLength(80)
  name?: string;

  @Field(() => String, { nullable: true, description: '#RRGGBB' }) @IsOptional() @IsString()
  color?: string | null;
}

@InputType('ApiSetGroupMembersInput')
export class ApiSetGroupMembersInput {
  @Field(() => ID) @IsString() group: string;

  @Field(() => [ID]) @IsArray() @ArrayMaxSize(500) @IsString({ each: true })
  students: string[];

  @Field(() => Boolean, { description: '`true` إضافة، `false` شيل' }) @IsBoolean()
  member: boolean;
}

@InputType('ApiGrantAccessInput')
export class ApiGrantAccessInput {
  @Field(() => ID, { nullable: true, description: 'طالب — أو `group`، واحد بس' })
  @IsOptional() @IsString() student?: string;

  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string;

  @Field(() => EntitlementScope) @IsEnum(EntitlementScope) scope: EntitlementScope;

  @Field(() => ID, { nullable: true, description: 'مع `COURSE` بس' })
  @IsOptional() @IsString() course?: string;

  @Field(() => Date, { nullable: true, description: 'فاضي = من غير نهاية' })
  @IsOptional() @Type(() => Date) @IsDate() endsAt?: Date | null;
}

@InputType('ApiCreateJoinCodeInput')
export class ApiCreateJoinCodeInput {
  @Field(() => ID) @IsString() group: string;

  @Field(() => Int) @IsInt() @Min(1) @Max(JOIN_CODE_MAX_USES_LIMIT) maxUses: number;

  @Field(() => Date) @Type(() => Date) @IsDate() expiresAt: Date;
}
