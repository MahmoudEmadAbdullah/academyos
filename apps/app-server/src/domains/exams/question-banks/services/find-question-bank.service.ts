import {
  courseFilter,
  currentStaffScope,
  inScope,
} from 'src/shared/utils/staff-scope.util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../schemas/question-bank.schema';

@Injectable()
export class FindQuestionBankService {
  constructor(
    @InjectModel(QuestionBank.name)
    private readonly model: Model<QuestionBankDocument>,
  ) {}

  async execute(platformId: string, id: string): Promise<QuestionBankDocument> {
    const bank = Types.ObjectId.isValid(id)
      ? await this.model.findOne({
          _id: new Types.ObjectId(id),
          platform: new Types.ObjectId(platformId),
          deleted: false,
        })
      : null;

    if (!bank || !inScope(currentStaffScope(), bank.course))
      throw new NotFoundException('بنك الأسئلة غير موجود');
    return bank;
  }
}
