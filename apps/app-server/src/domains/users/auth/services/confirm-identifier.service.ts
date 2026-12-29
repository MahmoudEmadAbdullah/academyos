import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { ConfirmIdentifierDto } from '../dto/confirm-identifier.dto';
import { SetUserPhoneService, SetUserEmailService } from '../../users/services';
import { OtpTokenService, VerifyOtpCodeService } from '../../verification/services';
import { AuthErrorCode, IdentifierType, OtpPurpose } from '@academyos/enums';

@Injectable()
export class ConfirmIdentifierService {
  constructor(
    private readonly otpTokenService: OtpTokenService,
    private readonly verifyOtpCodeService: VerifyOtpCodeService,
    private readonly setUserPhoneService: SetUserPhoneService,
    private readonly setUserEmailService: SetUserEmailService,
  ) {}

  async execute(userId: string, data: ConfirmIdentifierDto) {
    const payload = this.otpTokenService.decode(data.token);

    if (payload.purpose !== OtpPurpose.ADD_IDENTIFIER || payload.userId !== userId) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    await this.verifyOtpCodeService.execute({ otpId: payload.otpId, code: data.otp });

    const user =
      payload.type === IdentifierType.PHONE
        ? await this.setUserPhoneService.execute(userId, payload.identifier)
        : await this.setUserEmailService.execute(userId, payload.identifier);

    return { user: user.toObject() };
  }
}
