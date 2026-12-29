import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ClientContextDto } from '../sessions/dto/client-context.dto';
import { Gender } from '@academyos/enums';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @IsNotEmpty()
  fullname: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsEnum(Gender)
  gender: Gender;

  @Type(() => Date)
  @IsDate()
  dateOfBirth: Date;

  @IsOptional()
  @IsString()
  fcmToken?: string;

  @ValidateNested()
  @Type(() => ClientContextDto)
  context: ClientContextDto;

  @IsOptional()
  utm?: object | null;
}
