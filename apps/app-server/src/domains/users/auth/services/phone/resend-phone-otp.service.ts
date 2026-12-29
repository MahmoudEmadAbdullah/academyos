import { Injectable } from '@nestjs/common';
import { SendPhoneOtpService } from '../../../verification/services';
import { OtpPurpose } from '@academyos/enums';

@Injectable()
export class ResendPhoneOtpService {
  constructor(private readonly sendPhoneOtpService: SendPhoneOtpService) {}

  async execute(input: { phone: string; country: string; purpose: OtpPurpose }) {
    return this.sendPhoneOtpService.execute(input);
  }
}
