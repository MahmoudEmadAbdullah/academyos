import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  CommunityAnswer,
  CommunityAnswerDocument,
  CommunityModerationLog,
  CommunityModerationLogDocument,
} from 'src/domains/community/community/schemas';

@Injectable()
export class SetCommunityAnswerOfficialService {
  constructor(
    @InjectModel(CommunityAnswer.name) private readonly answerModel: Model<CommunityAnswerDocument>,
    @InjectModel(CommunityModerationLog.name) private readonly logModel: Model<CommunityModerationLogDocument>,
  ) {}

  async execute(id: string, official: boolean, adminId: string) {
    const answer = isValidObjectId(id) ? await this.answerModel.findOneAndUpdate({ _id: new Types.ObjectId(id), status: 'published' }, { $set: { official } }, { new: true }) : null;
    if (!answer) throw new NotFoundException('المحتوى غير موجود');
    await this.logModel.create({ targetType: 'answer', target: answer._id, member: answer.author, action: official ? 'official' : 'unofficial', by: 'admin', admin: new Types.ObjectId(adminId) });
    return answer;
  }
}
