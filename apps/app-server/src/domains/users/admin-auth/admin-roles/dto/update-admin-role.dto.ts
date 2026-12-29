import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAdminRoleDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(64)
  name?: string;

  @IsOptional() @IsString() @MaxLength(255)
  description?: string;
}
