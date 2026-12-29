import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { PhoneHelperService } from 'src/shared/helpers/services';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { FindUserByPhoneService } from '../../../users/services';
import { SendPhoneOtpService } from '../../../verification/services';
import { AuthErrorCode, OtpPurpose } from '@academyos/enums';

@Injectable()
export class ForgotPasswordWithPhoneService {
  constructor(
    private readonly phoneHelper: PhoneHelperService,
    private readonly findCountryByIdService: FindCountryByIdService,
    private readonly findUserByPhoneService: FindUserByPhoneService,
    private readonly sendPhoneOtpService: SendPhoneOtpService,
  ) {}

  async execute(input: { phone: string; country?: string }) {
    if (!input.country) {
      throw AuthException.badRequest(AuthErrorCode.IDENTIFIER_INVALID, 'الدولة مطلوبة مع رقم الهاتف');
    }

    const country = await this.findCountryByIdService.execute(input.country);
    const { e164: phone } = this.phoneHelper.normalize(input.phone, country.code);

    const user = await this.findUserByPhoneService.execute(phone);
    if (!user) throw new NotFoundException('لا يوجد حساب بهذا الرقم');
    if (user.blocked) throw AuthException.forbidden(AuthErrorCode.ACCOUNT_BLOCKED, user.blockedReason);

    const sent = await this.sendPhoneOtpService.execute({
      phone,
      country: String(country._id),
      purpose: OtpPurpose.RESET_PASSWORD,
    });

    return { user, phone, country: String(country._id), ...sent };
  }
}
