import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { normalizeEmail } from 'src/shared/utils/phone.util';
import { FindUserByEmailService } from '../../../users/services';
import { SendEmailOtpService } from '../../../verification/services';
import { AuthErrorCode, OtpPurpose } from '@academyos/enums';

@Injectable()
export class ForgotPasswordWithEmailService {
  constructor(
    private readonly findUserByEmailService: FindUserByEmailService,
    private readonly sendEmailOtpService: SendEmailOtpService,
  ) {}

  async execute(input: { email: string }) {
    const email = normalizeEmail(input.email);
    if (!email) {
      throw AuthException.badRequest(AuthErrorCode.IDENTIFIER_INVALID, 'البريد الإلكتروني غير صالح');
    }

    const user = await this.findUserByEmailService.execute(email);
    if (!user) throw new NotFoundException('لا يوجد حساب بهذا البريد');
    if (user.blocked) throw AuthException.forbidden(AuthErrorCode.ACCOUNT_BLOCKED, user.blockedReason);

    const sent = await this.sendEmailOtpService.execute({ email, purpose: OtpPurpose.RESET_PASSWORD });

    return { user, email, ...sent };
  }
}
