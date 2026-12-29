import { Field, InputType } from '@nestjs/graphql';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';
import { PlatformStage } from '@academyos/enums';

@InputType('AdminFindPlatformsHealthInput')
export class AdminFindPlatformsHealthInput extends AdminPaginationInput {
  @Field(() => PlatformStage, { nullable: true }) @IsOptional() @IsEnum(PlatformStage) stage?: PlatformStage;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) search?: string;
}
