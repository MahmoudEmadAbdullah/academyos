import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';

export class CreateLanguageDto {
  @IsString() @Matches(/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i, { message: 'يجب أن يكون code بصيغة BCP-47 مثل ar أو en-US' })
  code: string;

  @IsString() @IsNotEmpty() @MaxLength(64)
  title: string;

  @IsString() @IsNotEmpty() @MaxLength(64)
  nativeName: string;

  @IsOptional() @IsBoolean()
  rtl?: boolean;

  @IsOptional() @IsBoolean()
  active?: boolean;

  @IsOptional() @IsInt() @Min(0)
  displayOrder?: number;
}
