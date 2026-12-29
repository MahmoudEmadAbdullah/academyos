import { IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePlatformDto {
  @IsString() @IsNotEmpty() @MaxLength(120)
  name: string;

  @IsString() @IsNotEmpty()
  subdomain: string;

  @IsOptional() @IsString() @MaxLength(1000)
  description?: string;

  @IsOptional() @IsMongoId() country?: string;
  @IsOptional() @IsMongoId() currency?: string;

  @IsOptional() @IsString()
  locale?: string;
}
