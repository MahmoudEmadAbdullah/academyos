import { Injectable, NotFoundException } from '@nestjs/common';
import { AddIdentifierDto } from '../dto/add-identifier.dto';
import { FindUserByIdService } from '../../users/services';
import { OtpTokenService } from '../../verification/services';
import { AddPhoneService } from './phone/add-phone.service';
import { AddEmailService } from './email/add-email.service';
import { IdentifierType, OtpPurpose } from '@academyos/enums';

@Injectable()
export class AddIdentifierService {
  constructor(
    private readonly findUserByIdService: FindUserByIdService,
    private readonly otpTokenService: OtpTokenService,
    private readonly addPhoneService: AddPhoneService,
    private readonly addEmailService: AddEmailService,
  ) {}

  async execute(userId: string, data: AddIdentifierDto) {
    const user = await this.findUserByIdService.execute(userId);
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    const purpose = OtpPurpose.ADD_IDENTIFIER;

    switch (data.type) {
      case IdentifierType.PHONE: {
        const result = await this.addPhoneService.execute(user, {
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
            userId,
          }),
          resent: result.resent,
        };
      }

      case IdentifierType.EMAIL: {
        const result = await this.addEmailService.execute(user, { email: data.identifier });

        return {
          token: this.otpTokenService.issueChallenge({
            otpId: result.otpId,
            type: IdentifierType.EMAIL,
            identifier: result.email,
            purpose,
            userId,
          }),
          resent: result.resent,
        };
      }
    }
  }
}
