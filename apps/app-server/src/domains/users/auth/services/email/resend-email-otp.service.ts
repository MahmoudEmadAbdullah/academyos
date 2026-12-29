import { Injectable } from '@nestjs/common';
import { SendEmailOtpService } from '../../../verification/services';
import { OtpPurpose } from '@academyos/enums';

@Injectable()
export class ResendEmailOtpService {
  constructor(private readonly sendEmailOtpService: SendEmailOtpService) {}

  async execute(input: { email: string; purpose: OtpPurpose }) {
    return this.sendEmailOtpService.execute(input);
  }
}
