import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { ApiPaginationInput } from '../../../shared/inputs/pagination.input';

@InputType('ApiFindAllCurrenciesInput')
export class ApiFindAllCurrenciesInput extends ApiPaginationInput {
  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  search?: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional() @IsBoolean()
  active?: boolean;
}
