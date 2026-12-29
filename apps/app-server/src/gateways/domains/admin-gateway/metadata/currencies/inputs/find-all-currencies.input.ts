import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';

@InputType('AdminFindAllCurrenciesInput')
export class AdminFindAllCurrenciesInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true, description: 'بيبحث في title و currencyCode' })
  @IsOptional() @IsString()
  search?: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional() @IsBoolean()
  active?: boolean;
}
