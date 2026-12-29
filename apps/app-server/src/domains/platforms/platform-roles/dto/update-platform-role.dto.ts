import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PlatformAction } from '@academyos/enums';

export class UpdatePlatformRoleDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(64)
  title?: string;

  @IsOptional() @IsString() @MaxLength(255)
  description?: string;

  @IsOptional() @IsArray() @IsEnum(PlatformAction, { each: true })
  actions?: PlatformAction[];
}
