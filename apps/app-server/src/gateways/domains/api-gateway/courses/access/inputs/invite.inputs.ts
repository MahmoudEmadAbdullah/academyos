import { Field, ID, InputType } from '@nestjs/graphql';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, IsString, MaxLength } from 'class-validator';
import { MAX_STUDENT_INVITES } from 'src/shared/constants';

@InputType('ApiInviteStudentsInput')
export class ApiInviteStudentsInput {
  @Field(() => [String])
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MAX_STUDENT_INVITES)
  @IsString({ each: true }) @MaxLength(254, { each: true })
  emails: string[];

  @Field(() => ID, { nullable: true, description: 'مجموعة يتحطّوا فيها — اختياري' })
  @IsOptional() @IsString() group?: string | null;
}
