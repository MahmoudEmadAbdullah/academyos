import { Injectable } from '@nestjs/common';
import { ResendOtpDto } from '../dto/resend-otp.dto';
import { OtpTokenService } from '../../verification/services';
import { ResendPhoneOtpService } from './phone/resend-phone-otp.service';
import { ResendEmailOtpService } from './email/resend-email-otp.service';
import { IdentifierType } from '@academyos/enums';

@Injectable()
export class ResendOtpService {
  constructor(
    private readonly otpTokenService: OtpTokenService,
    private readonly resendPhoneOtpService: ResendPhoneOtpService,
    private readonly resendEmailOtpService: ResendEmailOtpService,
  ) {}

  async execute(data: ResendOtpDto) {
    const payload = this.otpTokenService.decode(data.token);

    const sent =
      payload.type === IdentifierType.PHONE
        ? await this.resendPhoneOtpService.execute({
            phone: payload.identifier,
            country: payload.country ?? '',
            purpose: payload.purpose,
          })
        : await this.resendEmailOtpService.execute({
            email: payload.identifier,
            purpose: payload.purpose,
          });

    const { iat, exp, ...rest } = payload;
    return {
      token: this.otpTokenService.issueChallenge({ ...rest, otpId: sent.otpId }),
      resent: sent.resent,
    };
  }
}
