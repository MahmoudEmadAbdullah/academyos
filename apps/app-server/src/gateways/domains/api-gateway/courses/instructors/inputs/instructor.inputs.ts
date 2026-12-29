import { Field, ID, InputType } from '@nestjs/graphql';
import { ArrayMaxSize, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { INSTRUCTOR_LIMITS } from '@academyos/constants';

@InputType('ApiSaveInstructorInput')
export class ApiSaveInstructorInput {
  @Field(() => ID, { nullable: true, description: 'مدرّس موجود — الغايب = جديد' })
  @IsOptional() @IsString() id?: string | null;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(INSTRUCTOR_LIMITS.name) name: string;

  @Field(() => String, { nullable: true, description: 'الرابط — الغايب بيتولّد من الاسم مرّة' })
  @IsOptional() @IsString() @MaxLength(INSTRUCTOR_LIMITS.slug) slug?: string | null;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(INSTRUCTOR_LIMITS.title) title?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(INSTRUCTOR_LIMITS.bio) bio?: string | null;
  @Field(() => String, { nullable: true, description: '`media://<scid>` من المكتبة — `null` بيشيلها' })
  @IsOptional() @IsString() @MaxLength(300) photo?: string | null;

  @Field(() => [String], { nullable: true })
  @IsOptional() @IsArray() @ArrayMaxSize(INSTRUCTOR_LIMITS.subjects) @IsString({ each: true }) @MaxLength(INSTRUCTOR_LIMITS.subject, { each: true })
  subjects?: string[] | null;

  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() visible?: boolean | null;
}
