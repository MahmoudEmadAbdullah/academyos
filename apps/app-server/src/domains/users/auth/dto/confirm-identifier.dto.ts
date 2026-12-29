import { IsNotEmpty, IsString } from 'class-validator';

export class ConfirmIdentifierDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @IsNotEmpty()
  otp: string;
}
