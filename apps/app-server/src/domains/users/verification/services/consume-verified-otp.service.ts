import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { Otp, OtpDocument } from '../schemas/otp.schema';
import { AuthErrorCode } from '@academyos/enums';

@Injectable()
export class ConsumeVerifiedOtpService {
  constructor(
    @InjectModel(Otp.name) private readonly otpModel: Model<OtpDocument>,
  ) {}

  async execute(otpId: string): Promise<void> {
    if (!Types.ObjectId.isValid(otpId)) throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    const consumed = await this.otpModel.findOneAndUpdate(
      { _id: new Types.ObjectId(otpId), verifiedAt: { $ne: null }, usedAt: null },
      { $set: { usedAt: new Date() } },
    );

    if (!consumed) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID, 'هذه العملية استُخدمت بالفعل أو انتهت — ابدأ من جديد');
    }
  }
}
