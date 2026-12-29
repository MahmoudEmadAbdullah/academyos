import { IsBoolean, IsEnum, IsMongoId, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { PlatformStatus } from '@academyos/enums';

export class FindAllPlatformsDto {
  @IsOptional() @Type(() => Number) @IsNumber() page?: number;
  @IsOptional() @Type(() => Number) @IsNumber() limit?: number;
  @IsOptional() @IsString() sort?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(PlatformStatus) status?: PlatformStatus;
  @IsOptional() @IsMongoId() owner?: string;
  @IsOptional() @IsBoolean() internal?: boolean;
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
}
