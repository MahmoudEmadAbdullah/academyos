import { Field, ID, InputType } from '@nestjs/graphql';
import { IsBoolean, IsEnum, IsMongoId, IsOptional, IsString, Matches } from 'class-validator';
import { AdminPaginationInput } from '../../../shared/inputs/pagination.input';
import { PlatformStatus } from '@academyos/enums';

@InputType('AdminFindAllPlatformsInput')
export class AdminFindAllPlatformsInput extends AdminPaginationInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() search?: string;
  @Field(() => PlatformStatus, { nullable: true }) @IsOptional() @IsEnum(PlatformStatus) status?: PlatformStatus;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() owner?: string;
  @Field(() => Boolean, { nullable: true, description: 'true = الداخلية بس · false = الخارجية بس' }) @IsOptional() @IsBoolean() internal?: boolean;
  @Field(() => String, { nullable: true, description: 'تاريخ الإنشاء من — YYYY-MM-DD بتوقيت القاهرة' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) from?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) to?: string;
}

@InputType('AdminSetPlatformStatusInput')
export class AdminSetPlatformStatusInput {
  @Field(() => ID) @IsString() platform: string;
  @Field(() => PlatformStatus) @IsEnum(PlatformStatus) status: PlatformStatus;
}

@InputType('AdminSetPlatformInternalInput')
export class AdminSetPlatformInternalInput {
  @Field(() => ID) @IsMongoId() platform: string;
  @Field(() => Boolean) @IsBoolean() internal: boolean;
}
