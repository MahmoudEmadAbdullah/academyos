import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

@InputType()
export class ApiCourseLearnersProgressInput {
  @Field(() => ID, { description: 'id الكورس أو scid' })
  @IsString() @MaxLength(64)
  course: string;

  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional() @IsInt() @Min(1)
  page?: number;

  @Field(() => Int, { nullable: true, defaultValue: 20 })
  @IsOptional() @IsInt() @Min(1) @Max(50)
  limit?: number;
}
