import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class FindAllCountriesDto {
  @IsOptional() @Type(() => Number) @IsNumber()
  page?: number;

  @IsOptional() @Type(() => Number) @IsNumber()
  limit?: number;

  @IsOptional() @IsString()
  sort?: string;

  @IsOptional() @IsString()
  search?: string;

  @IsOptional() @IsBoolean()
  active?: boolean;
}
