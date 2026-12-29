import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UpdateLanguageDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(64)
  title?: string;

  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(64)
  nativeName?: string;

  @IsOptional() @IsBoolean()
  rtl?: boolean;

  @IsOptional() @IsBoolean()
  active?: boolean;

  @IsOptional() @IsInt() @Min(0)
  displayOrder?: number;
}
