import { Injectable } from '@nestjs/common';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { OtpTokenService, VerifyOtpCodeService } from '../../verification/services';

@Injectable()
export class VerifyOtpService {
  constructor(
    private readonly otpTokenService: OtpTokenService,
    private readonly verifyOtpCodeService: VerifyOtpCodeService,
  ) {}

  async execute(data: VerifyOtpDto) {
    const payload = this.otpTokenService.decode(data.token);

    await this.verifyOtpCodeService.execute({ otpId: payload.otpId, code: data.otp });

    return { token: this.otpTokenService.issueVerified(payload) };
  }
}
