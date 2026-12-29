import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OTP_MAX_VERIFY_ATTEMPTS } from 'src/shared/constants';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { arabicToEnglishNumbers } from 'src/shared/utils/phone.util';
import { Otp, OtpDocument } from '../schemas/otp.schema';
import { AuthErrorCode } from '@academyos/enums';

@Injectable()
export class VerifyOtpCodeService {
  constructor(
    @InjectModel(Otp.name) private readonly otpModel: Model<OtpDocument>,
  ) {}

  async execute(input: {
    otpId: string;
    code: string;
    platform?: string | null;
  }): Promise<OtpDocument> {
    const { otpId } = input;

    if (!Types.ObjectId.isValid(otpId)) {
      throw new AuthException(AuthErrorCode.OTP_EXPIRED);
    }

    const otp = await this.otpModel.findById(otpId);
    if (!otp) {
      throw new AuthException(AuthErrorCode.OTP_EXPIRED);
    }

    if (input.platform !== undefined) {
      const expected = input.platform ? String(input.platform) : null;
      const actual = otp.platform ? String(otp.platform) : null;

      if (expected !== actual) {
        throw new AuthException(AuthErrorCode.OTP_INVALID, 'رمز التحقق لا يخص هذه المنصّة');
      }
    }

    if (otp.verifiedAt) {
      throw new AuthException(AuthErrorCode.OTP_INVALID);
    }

    if (otp.verifyAttempts >= OTP_MAX_VERIFY_ATTEMPTS) {
      await this.otpModel.deleteOne({ _id: otp._id });
      throw AuthException.badRequest(AuthErrorCode.OTP_TOO_MANY_ATTEMPTS);
    }

    const code = arabicToEnglishNumbers(input.code);

    if (otp.code !== code) {
      await this.otpModel.updateOne(
        { _id: otp._id },
        { $inc: { verifyAttempts: 1 } },
      );
      throw new AuthException(AuthErrorCode.OTP_INVALID);
    }

    otp.verifiedAt = new Date();
    return otp.save();
  }
}
