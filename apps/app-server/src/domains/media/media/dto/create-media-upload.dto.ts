import { IsInt, IsMongoId, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateMediaUploadDto {
  @IsMongoId()
  platform: string;

  @IsString() @IsNotEmpty() @MaxLength(255)
  filename: string;

  @IsString() @IsNotEmpty()
  mimetype: string;

  @IsInt() @Min(1)
  sizeInBytes: number;
}
