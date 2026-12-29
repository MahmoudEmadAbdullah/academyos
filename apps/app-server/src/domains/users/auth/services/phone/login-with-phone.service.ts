import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { PhoneHelperService } from 'src/shared/helpers/services';
import { comparePassword } from 'src/shared/utils/password.util';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { FindUserByPhoneService } from '../../../users/services';
import { AuthErrorCode } from '@academyos/enums';

@Injectable()
export class LoginWithPhoneService {
  constructor(
    private readonly phoneHelper: PhoneHelperService,
    private readonly findCountryByIdService: FindCountryByIdService,
    private readonly findUserByPhoneService: FindUserByPhoneService,
  ) {}

  async execute(input: { phone: string; country?: string; password: string }) {
    if (!input.country) {
      throw AuthException.badRequest(AuthErrorCode.IDENTIFIER_INVALID, 'الدولة مطلوبة مع رقم الهاتف');
    }

    const country = await this.findCountryByIdService.execute(input.country);
    const { e164: phone } = this.phoneHelper.normalize(input.phone, country.code);

    const user = await this.findUserByPhoneService.execute(phone, { withPassword: true });

    if (!user || !(await comparePassword(input.password, user.password))) {
      throw new AuthException(AuthErrorCode.INVALID_CREDENTIALS);
    }

    if (user.blocked) {
      throw AuthException.forbidden(AuthErrorCode.ACCOUNT_BLOCKED, user.blockedReason);
    }

    return user;
  }
}
