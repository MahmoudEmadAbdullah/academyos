import { Injectable } from '@nestjs/common';
import { UtmInfo } from 'src/shared/types/utm-info.type';
import { hashPassword } from 'src/shared/utils/password.util';
import { CreateUserService } from '../../../users/services';
import { Gender } from '@academyos/enums';

@Injectable()
export class RegisterWithPhoneService {
  constructor(private readonly createUserService: CreateUserService) {}

  async execute(input: {
    phone: string;
    country: string;
    fullname: string;
    password: string;
    gender: Gender;
    dateOfBirth: Date;
    fcmToken?: string | null;
    utm?: UtmInfo | null;
    register_source?: string | null;
  }) {
    return this.createUserService.execute({
      fullname: input.fullname,
      password: await hashPassword(input.password),
      gender: input.gender,
      dateOfBirth: input.dateOfBirth,
      phone: input.phone,
      phoneVerified: true,
      country: input.country,
      email: null,
      emailVerified: false,
      fcmToken: input.fcmToken ?? null,
      utm: input.utm ?? null,
      register_source: input.register_source ?? null,
    });
  }
}
