import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateMediaDto {
  @IsOptional() @IsString() @MaxLength(255) title?: string;
  @IsOptional() @IsString() @MaxLength(255) alt?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
}
