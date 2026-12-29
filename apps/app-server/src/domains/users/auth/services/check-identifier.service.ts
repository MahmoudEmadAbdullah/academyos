import { Injectable } from '@nestjs/common';
import { CheckIdentifierDto } from '../dto/check-identifier.dto';
import { CheckPhoneService } from './phone/check-phone.service';
import { CheckEmailService } from './email/check-email.service';
import { OtpTokenService } from '../../verification/services';
import { IdentifierType, OtpPurpose } from '@academyos/enums';

@Injectable()
export class CheckIdentifierService {
  constructor(
    private readonly checkPhoneService: CheckPhoneService,
    private readonly checkEmailService: CheckEmailService,
    private readonly otpTokenService: OtpTokenService,
  ) {}

  async execute(data: CheckIdentifierDto) {
    const purpose = OtpPurpose.REGISTER;

    switch (data.type) {
      case IdentifierType.PHONE: {
        const result = await this.checkPhoneService.execute({
          phone: data.identifier,
          country: data.country,
          purpose,
        });

        return {
          token: this.otpTokenService.issueChallenge({
            otpId: result.otpId,
            type: IdentifierType.PHONE,
            identifier: result.phone,
            country: result.country,
            purpose,
          }),
          resent: result.resent,
        };
      }

      case IdentifierType.EMAIL: {
        const result = await this.checkEmailService.execute({
          email: data.identifier,
          purpose,
        });

        return {
          token: this.otpTokenService.issueChallenge({
            otpId: result.otpId,
            type: IdentifierType.EMAIL,
            identifier: result.email,
            purpose,
          }),
          resent: result.resent,
        };
      }
    }
  }
}
