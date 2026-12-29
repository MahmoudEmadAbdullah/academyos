import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';

@InputType('AdminFindAllRolesInput')
export class AdminFindAllRolesInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  search?: string;
}
