import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { normalizeEmail } from 'src/shared/utils/phone.util';
import { FindUserByEmailService } from '../../../users/services';
import { SendEmailOtpService } from '../../../verification/services';
import { AuthErrorCode, OtpPurpose } from '@academyos/enums';

@Injectable()
export class CheckEmailService {
  constructor(
    private readonly findUserByEmailService: FindUserByEmailService,
    private readonly sendEmailOtpService: SendEmailOtpService,
  ) {}

  async execute(input: { email: string; purpose: OtpPurpose }) {
    const email = normalizeEmail(input.email);
    if (!email) {
      throw AuthException.badRequest(AuthErrorCode.IDENTIFIER_INVALID, 'البريد الإلكتروني غير صالح');
    }

    const existing = await this.findUserByEmailService.execute(email);
    if (existing) {
      throw AuthException.conflict(AuthErrorCode.IDENTIFIER_ALREADY_USED, 'البريد الإلكتروني مستخدم بالفعل');
    }

    const sent = await this.sendEmailOtpService.execute({ email, purpose: input.purpose });

    return { email, ...sent };
  }
}
