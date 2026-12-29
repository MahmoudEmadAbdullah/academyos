import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StudentInvite, StudentInviteDocument } from '../schemas/student-invite.schema';

const PENDING_LIMIT = 500;

@Injectable()
export class FindStudentInvitesService {
  constructor(@InjectModel(StudentInvite.name) private readonly model: Model<StudentInviteDocument>) {}

  pending(platformId: string): Promise<StudentInviteDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), acceptedAt: null })
      .sort({ createdAt: -1 })
      .limit(PENDING_LIMIT)
      .populate('group', 'name color')
      .exec();
  }

  async cancel(platformId: string, inviteId: string): Promise<void> {
    if (!Types.ObjectId.isValid(inviteId)) throw new NotFoundException('الدعوة غير موجودة');

    const result = await this.model.deleteOne({
      _id: new Types.ObjectId(inviteId),
      platform: new Types.ObjectId(platformId),
      acceptedAt: null,
    });
    if (!result.deletedCount) throw new NotFoundException('الدعوة غير موجودة');
  }
}
