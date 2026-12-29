import { BadRequestException, Injectable } from '@nestjs/common';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { SendEmailOtpService } from 'src/domains/users/verification/services';
import { normalizeEmail } from 'src/shared/utils/phone.util';
import { BuildPlatformBrandService } from './build-platform-brand.service';
import { OtpPurpose } from '@academyos/enums';

export interface StartAuthResult {
  otpId: string;
  resent: boolean;
}

@Injectable()
export class StartAccountAuthService {
  constructor(
    private readonly sendEmailOtpService: SendEmailOtpService,
    private readonly buildPlatformBrandService: BuildPlatformBrandService,
  ) {}

  async execute(platform: PlatformDocument, rawEmail: string): Promise<StartAuthResult> {
    const email = normalizeEmail(rawEmail);
    if (!email) throw new BadRequestException('البريد الإلكتروني غير صالح');

    const brand = this.buildPlatformBrandService.execute(platform);

    const { otpId, resent } = await this.sendEmailOtpService.execute({
      email,
      purpose: OtpPurpose.REGISTER,
      brand,
    });

    return { otpId, resent };
  }
}
