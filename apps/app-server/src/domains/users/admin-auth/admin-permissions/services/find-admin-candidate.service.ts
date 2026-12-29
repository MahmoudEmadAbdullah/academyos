import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../../users/schemas/user.schema';

const MIN_PHONE_DIGITS = 8;

@Injectable()
export class FindAdminCandidateService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) {}

  async execute(identifier: string): Promise<UserDocument | null> {
    const value = identifier.trim();

    if (value.includes('@')) {
      return this.userModel.findOne({ email: value.toLowerCase(), deleted: false }).populate('adminRole');
    }

    const digits = value.replace(/\D/g, '').replace(/^0+/, '');
    if (digits.length < MIN_PHONE_DIGITS) throw new BadRequestException('يُرجى إدخال البريد الإلكتروني أو رقم الهاتف كاملًا.');

    const matches = await this.userModel
      .find({ phone: { $regex: `${digits}$` }, deleted: false })
      .limit(2)
      .populate('adminRole');
    return matches.length === 1 ? matches[0] : null;
  }
}
