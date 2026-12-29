import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { IsDate, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PlatformAccountStatus } from '@academyos/enums';

@InputType('ApiFindPlatformStudentsInput')
export class ApiFindPlatformStudentsInput {
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number;

  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(100)
  limit?: number;

  @Field(() => PlatformAccountStatus, { nullable: true })
  @IsOptional() @IsEnum(PlatformAccountStatus)
  status?: PlatformAccountStatus;

  @Field(() => ID, { nullable: true, description: 'أعضاء مجموعة بعينها' })
  @IsOptional() @IsString()
  group?: string;

  @Field(() => String, { nullable: true, description: 'بحث بالاسم أو البريد أو الرقم' })
  @IsOptional() @IsString() @MaxLength(120)
  search?: string;
}

@InputType('ApiSetStudentStatusInput')
export class ApiSetStudentStatusInput {
  @Field(() => ID) @IsString() student: string;

  @Field(() => PlatformAccountStatus) @IsEnum(PlatformAccountStatus)
  status: PlatformAccountStatus;
}

@InputType('ApiAddStudentInput')
export class ApiAddStudentInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(254) email: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(32) phone?: string | null;
  @Field(() => ID, { nullable: true, description: 'وصول مباشر للكورس ده' }) @IsOptional() @IsString() course?: string | null;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() group?: string | null;
  @Field(() => Date, { nullable: true, description: 'نهاية الوصول — الفاضي = من غير نهاية' }) @IsOptional() @IsDate() endsAt?: Date | null;
}
