import { Field, ID, InputType } from '@nestjs/graphql';
import { IsMongoId } from 'class-validator';

@InputType('AdminAssignRoleInput')
export class AdminAssignRoleInput {
  @Field(() => ID) @IsMongoId() user: string;
  @Field(() => ID) @IsMongoId() role: string;
}
