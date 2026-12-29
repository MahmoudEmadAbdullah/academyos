import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

@InputType('AdminPaginationInput')
export class AdminPaginationInput {
  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional() @IsInt() @Min(1)
  page?: number;

  @Field(() => Int, { nullable: true, defaultValue: 20 })
  @IsOptional() @IsInt() @Min(1) @Max(100)
  limit?: number;

  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  sort?: string;
}
