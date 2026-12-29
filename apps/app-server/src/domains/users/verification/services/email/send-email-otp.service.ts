import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { OTP_LENGTH, OTP_MAX_SENDS } from 'src/shared/constants';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { otpGenerate } from 'src/shared/utils/otp-generate.util';
import { Otp, OtpDocument } from '../../schemas/otp.schema';
import { OtpSentResult } from '../../dto/otp-token.dto';
import { OtpBrand } from '../../dto/otp-brand.dto';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { AuthErrorCode, IdentifierType, OtpPurpose } from '@academyos/enums';

@Injectable()
export class SendEmailOtpService {
  constructor(
    @InjectModel(Otp.name) private readonly otpModel: Model<OtpDocument>,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(input: {
    email: string;
    purpose: OtpPurpose;
    brand?: OtpBrand | null;
  }): Promise<OtpSentResult> {
    const { email, purpose, brand } = input;
    const platform = brand ? new Types.ObjectId(brand.platform) : null;

    let otp = await this.otpModel.findOne({
      type: IdentifierType.EMAIL,
      identifier: email,
      purpose,
      platform,
      verifiedAt: null,
    });

    let resent = false;

    if (otp) {
      if (otp.sendCount >= OTP_MAX_SENDS) {
        throw AuthException.badRequest(AuthErrorCode.OTP_TOO_MANY_ATTEMPTS);
      }
      otp.sendCount += 1;
      await otp.save();
      resent = true;
    } else {
      otp = await this.otpModel.create({
        type: IdentifierType.EMAIL,
        identifier: email,
        purpose,
        platform,
        code: otpGenerate(OTP_LENGTH),
      });
    }

    await this.rabbitMqService.pushToQueue(
      QUEUES.SEND_EMAIL_OTP,
      { to: email, code: otp.code, purpose, brand: brand ?? null, locale: requestLocale() },
      { useDLQ: true },
    );

    return { otpId: String(otp._id), resent };
  }
}
