import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { MediaKind } from '@academyos/enums';

export class FindPlatformMediaDto {
  @IsOptional() @Type(() => Number) @IsNumber() page?: number;
  @IsOptional() @Type(() => Number) @IsNumber() limit?: number;
  @IsOptional() @IsString() sort?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsEnum(MediaKind) kind?: MediaKind;
}
