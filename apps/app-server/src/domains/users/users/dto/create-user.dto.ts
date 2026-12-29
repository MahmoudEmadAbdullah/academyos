import { UtmInfo } from 'src/shared/types/utm-info.type';
import { Gender } from '@academyos/enums';

export interface CreateUserDto {
  fullname: string;
  password: string;
  gender: Gender;
  dateOfBirth: Date;
  phone?: string | null;
  country?: string | null;
  email?: string | null;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  fcmToken?: string | null;
  utm?: UtmInfo | null;
  register_source?: string | null;
}
