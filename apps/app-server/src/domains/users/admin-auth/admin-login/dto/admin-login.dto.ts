import { Type } from 'class-transformer';
import { IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ClientContextDto } from '../../../auth/sessions/dto/client-context.dto';
import { IdentifierType } from '@academyos/enums';

export class AdminLoginDto {
  @IsEnum(IdentifierType)
  type: IdentifierType;

  @IsString() @IsNotEmpty()
  identifier: string;

  @IsString() @IsNotEmpty()
  password: string;

  @IsOptional() @IsMongoId()
  country?: string;

  @ValidateNested() @Type(() => ClientContextDto)
  context: ClientContextDto;
}
