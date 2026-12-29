import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';
import { UpdateUserProfileDto } from '../dto/update-user-profile.dto';

@Injectable()
export class UpdateUserProfileService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(userId: string, data: UpdateUserProfileDto): Promise<UserDocument> {
    const $set: Record<string, unknown> = {};
    if (data.fullname !== undefined) $set.fullname = data.fullname.trim();
    if (data.gender !== undefined) $set.gender = data.gender;
    if (data.dateOfBirth !== undefined) $set.dateOfBirth = data.dateOfBirth;
    if (data.language !== undefined) $set.language = data.language;
    if (data.country !== undefined) $set.country = new Types.ObjectId(data.country);

    const updated = await this.userModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userId), deleted: false },
      { $set },
      { new: true },
    );

    if (!updated) throw new NotFoundException('المستخدم غير موجود');
    return updated;
  }
}
