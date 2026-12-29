import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { hashPassword } from 'src/shared/utils/password.util';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { ConsumeVerifiedOtpService, OtpTokenService } from '../../verification/services';
import { UpdateUserPasswordService } from '../../users/services';
import { RevokeAllSessionsService } from '../sessions/services';
import { AuthErrorCode, OtpPurpose, SessionRevokeReason, SessionSubject } from '@academyos/enums';

@Injectable()
export class ResetPasswordService {
  constructor(
    private readonly otpTokenService: OtpTokenService,
    private readonly consumeVerifiedOtpService: ConsumeVerifiedOtpService,
    private readonly updateUserPasswordService: UpdateUserPasswordService,
    private readonly revokeAllSessionsService: RevokeAllSessionsService,
  ) {}

  async execute(data: ResetPasswordDto) {
    const payload = this.otpTokenService.decode(data.token, { requireVerified: true });

    if (payload.purpose !== OtpPurpose.RESET_PASSWORD || !payload.userId) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    await this.consumeVerifiedOtpService.execute(payload.otpId);

    await this.updateUserPasswordService.execute(payload.userId, await hashPassword(data.password));

    const revoked = await this.revokeAllSessionsService.execute({
      subject: payload.userId,
      subjectType: SessionSubject.USER,
      reason: SessionRevokeReason.PASSWORD_RESET,
    });

    return { message: 'تم تغيير كلمة المرور — سجّل الدخول من جديد', revokedSessions: revoked };
  }
}
