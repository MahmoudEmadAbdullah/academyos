import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Gender, Language } from '@academyos/enums';

export class UpdateUserProfileDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(120)
  fullname?: string;

  @IsOptional() @IsEnum(Gender)
  gender?: Gender;

  @IsOptional() @Type(() => Date) @IsDate()
  dateOfBirth?: Date;

  @IsOptional() @IsEnum(Language)
  language?: Language;

  @IsOptional() @IsMongoId()
  country?: string;
}
