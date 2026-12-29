import { Field, ID, InputType } from '@nestjs/graphql';
import { IsBoolean, IsMongoId, IsOptional, IsString } from 'class-validator';
import { ApiPaginationInput } from '../../../shared/inputs/pagination.input';

@InputType('ApiFindAllCitiesInput')
export class ApiFindAllCitiesInput extends ApiPaginationInput {
  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  search?: string;

  @Field(() => ID, { nullable: true })
  @IsOptional() @IsMongoId()
  country?: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional() @IsBoolean()
  active?: boolean;
}
