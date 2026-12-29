import { IsInt, IsOptional, Min } from 'class-validator';

export class ConfirmMediaUploadDto {
  @IsOptional() @IsInt() @Min(1) width?: number;
  @IsOptional() @IsInt() @Min(1) height?: number;
  @IsOptional() @IsInt() @Min(0) durationSec?: number;
}
