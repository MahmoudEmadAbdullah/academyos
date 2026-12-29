import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { comparePassword } from 'src/shared/utils/password.util';
import { normalizeEmail } from 'src/shared/utils/phone.util';
import { FindUserByEmailService } from '../../../users/services';
import { AuthErrorCode } from '@academyos/enums';

@Injectable()
export class LoginWithEmailService {
  constructor(private readonly findUserByEmailService: FindUserByEmailService) {}

  async execute(input: { email: string; password: string }) {
    const email = normalizeEmail(input.email);
    if (!email) {
      throw AuthException.badRequest(AuthErrorCode.IDENTIFIER_INVALID, 'البريد الإلكتروني غير صالح');
    }

    const user = await this.findUserByEmailService.execute(email, { withPassword: true });

    if (!user || !(await comparePassword(input.password, user.password))) {
      throw new AuthException(AuthErrorCode.INVALID_CREDENTIALS);
    }

    if (user.blocked) {
      throw AuthException.forbidden(AuthErrorCode.ACCOUNT_BLOCKED, user.blockedReason);
    }

    return user;
  }
}
