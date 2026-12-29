import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ASSISTANT_MESSAGE_MAX_LENGTH } from 'src/shared/constants';

export class RestAssistantPageContextDto {
  @IsOptional()
  @IsString()
  @MaxLength(512)
  path?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;
}

export class RestAssistantStreamDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(ASSISTANT_MESSAGE_MAX_LENGTH)
  message!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  conversationId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RestAssistantPageContextDto)
  context?: RestAssistantPageContextDto;
}
