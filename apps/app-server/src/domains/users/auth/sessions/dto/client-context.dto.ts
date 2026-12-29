import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { DevicePlatform } from '@academyos/enums';

export class ClientContextDto {
  @MaxLength(128)
  @IsNotEmpty({ message: 'معرّف الجهاز (deviceId) مطلوب' })
  @IsString()
  deviceId: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  deviceName?: string;

  @IsOptional()
  @IsEnum(DevicePlatform)
  platform?: DevicePlatform;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  appVersion?: string;

  @IsOptional()
  @IsBoolean()
  useCookies?: boolean;
}
