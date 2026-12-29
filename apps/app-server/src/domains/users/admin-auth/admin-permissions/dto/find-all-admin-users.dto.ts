import { IsMongoId, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class FindAllAdminUsersDto {
  @IsOptional() @Type(() => Number) @IsNumber()
  page?: number;

  @IsOptional() @Type(() => Number) @IsNumber()
  limit?: number;

  @IsOptional() @IsString()
  sort?: string;

  @IsOptional() @IsString()
  search?: string;

  @IsOptional() @IsMongoId()
  role?: string;
}
