import { Field, ID, InputType } from '@nestjs/graphql';
import { IsMongoId, IsOptional, IsString } from 'class-validator';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';

@InputType('AdminFindAllAdminUsersInput')
export class AdminFindAllAdminUsersInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true })
  @IsOptional() @IsString()
  search?: string;

  @Field(() => ID, { nullable: true, description: 'فلترة بدور' })
  @IsOptional() @IsMongoId()
  role?: string;
}
