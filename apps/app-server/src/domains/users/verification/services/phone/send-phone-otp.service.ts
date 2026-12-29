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
import { AuthErrorCode, IdentifierType, OtpPurpose } from '@academyos/enums';

@Injectable()
export class SendPhoneOtpService {
  constructor(
    @InjectModel(Otp.name) private readonly otpModel: Model<OtpDocument>,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(input: {
    phone: string;
    country: string;
    purpose: OtpPurpose;
    brand?: OtpBrand | null;
  }): Promise<OtpSentResult> {
    const { phone, country, purpose, brand } = input;
    const platform = brand ? new Types.ObjectId(brand.platform) : null;

    let otp = await this.otpModel.findOne({
      type: IdentifierType.PHONE,
      identifier: phone,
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
        type: IdentifierType.PHONE,
        identifier: phone,
        purpose,
        platform,
        code: otpGenerate(OTP_LENGTH),
        country: new Types.ObjectId(country),
      });
    }

    await this.rabbitMqService.pushToQueue(
      QUEUES.SEND_PHONE_OTP,
      { to: phone, code: otp.code, purpose, brand: brand ?? null },
      { useDLQ: true },
    );

    return { otpId: String(otp._id), resent };
  }
}
