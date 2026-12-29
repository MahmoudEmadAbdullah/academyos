import { IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { IdentifierType } from '@academyos/enums';

export class CheckIdentifierDto {
  @IsEnum(IdentifierType)
  type: IdentifierType;

  @IsString()
  @IsNotEmpty()
  identifier: string;

  @IsOptional()
  @IsMongoId()
  country?: string;
}
