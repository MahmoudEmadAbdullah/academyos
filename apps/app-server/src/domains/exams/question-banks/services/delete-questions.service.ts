import {
  courseFilter,
  currentStaffScope,
} from 'src/shared/utils/staff-scope.util';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../schemas/question-bank.schema';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Question, QuestionDocument } from '../schemas/question.schema';

@Injectable()
export class DeleteQuestionsService {
  constructor(
    @InjectModel(Question.name) private readonly model: Model<QuestionDocument>,
    @InjectModel(QuestionBank.name)
    private readonly bankModel: Model<QuestionBankDocument>,
  ) {}

  async execute(platformId: string, ids: string[]): Promise<number> {
    const valid = [...new Set(ids)]
      .filter((id) => Types.ObjectId.isValid(id))
      .slice(0, 500);
    if (!valid.length) return 0;

    const platform = new Types.ObjectId(platformId);
    const scope = currentStaffScope();
    const banks = scope
      ? await this.bankModel
          .find({ platform, ...courseFilter(scope) })
          .distinct('_id')
      : null;
    const result = await this.model.updateMany(
      {
        _id: { $in: valid.map((id) => new Types.ObjectId(id)) },
        platform,
        deleted: false,
        ...(banks ? { bank: { $in: banks } } : {}),
      },
      { $set: { deleted: true } },
    );
    return result.modifiedCount;
  }
}
