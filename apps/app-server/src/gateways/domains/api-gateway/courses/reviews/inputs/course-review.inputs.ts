import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { COURSE_REVIEW_COMMENT_MAX } from 'src/shared/constants';
import { CourseReviewStatus } from '@academyos/enums';

@InputType('ApiSaveCourseReviewInput')
export class ApiSaveCourseReviewInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => String, { description: 'slug الكورس' }) @IsString() course: string;
  @Field(() => Int) @IsInt() @Min(1) @Max(5) rating: number;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(COURSE_REVIEW_COMMENT_MAX) comment?: string | null;
}

@InputType('ApiCourseReviewsInput')
export class ApiCourseReviewsInput {
  @Field(() => ID, { nullable: true, description: 'فاضي = كل الكورسات' }) @IsOptional() @IsString() course?: string | null;
  @Field(() => CourseReviewStatus, { nullable: true }) @IsOptional() @IsEnum(CourseReviewStatus) status?: CourseReviewStatus | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) search?: string | null;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number | null;
}
