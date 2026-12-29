import { Injectable } from '@nestjs/common';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { OtpTokenService } from '../../verification/services';
import { ForgotPasswordWithPhoneService } from './phone/forgot-password-with-phone.service';
import { ForgotPasswordWithEmailService } from './email/forgot-password-with-email.service';
import { IdentifierType, OtpPurpose } from '@academyos/enums';

@Injectable()
export class ForgotPasswordService {
  constructor(
    private readonly otpTokenService: OtpTokenService,
    private readonly forgotPasswordWithPhoneService: ForgotPasswordWithPhoneService,
    private readonly forgotPasswordWithEmailService: ForgotPasswordWithEmailService,
  ) {}

  async execute(data: ForgotPasswordDto) {
    const purpose = OtpPurpose.RESET_PASSWORD;

    switch (data.type) {
      case IdentifierType.PHONE: {
        const result = await this.forgotPasswordWithPhoneService.execute({
          phone: data.identifier,
          country: data.country,
        });

        return {
          token: this.otpTokenService.issueChallenge({
            otpId: result.otpId,
            type: IdentifierType.PHONE,
            identifier: result.phone,
            country: result.country,
            purpose,
            userId: String(result.user._id),
          }),
          resent: result.resent,
        };
      }

      case IdentifierType.EMAIL: {
        const result = await this.forgotPasswordWithEmailService.execute({ email: data.identifier });

        return {
          token: this.otpTokenService.issueChallenge({
            otpId: result.otpId,
            type: IdentifierType.EMAIL,
            identifier: result.email,
            purpose,
            userId: String(result.user._id),
          }),
          resent: result.resent,
        };
      }
    }
  }
}
