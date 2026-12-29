import { Field, InputType } from '@nestjs/graphql';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';

@InputType('AdminFindAllCountriesInput')
export class AdminFindAllCountriesInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  search?: string;

  @Field(() => Boolean, { nullable: true, description: 'مش مبعوت → الكل (نشط وغير نشط)' })
  @IsOptional() @IsBoolean()
  active?: boolean;
}
