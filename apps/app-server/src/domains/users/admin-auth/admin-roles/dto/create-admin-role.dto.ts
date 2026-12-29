import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { AdminScope } from '@academyos/enums';

export class CreateAdminRoleDto {
  @IsString() @IsNotEmpty() @MaxLength(64)
  name: string;

  @IsOptional() @IsString() @MaxLength(255)
  description?: string;

  @IsOptional() @IsArray() @IsEnum(AdminScope, { each: true })
  scopes?: AdminScope[];
}
