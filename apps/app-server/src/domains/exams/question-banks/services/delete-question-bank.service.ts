import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Question, QuestionDocument } from '../schemas/question.schema';
import { FindQuestionBankService } from './find-question-bank.service';

@Injectable()
export class DeleteQuestionBankService {
  constructor(
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
    private readonly findQuestionBankService: FindQuestionBankService,
  ) {}

  async execute(platformId: string, id: string): Promise<void> {
    const bank = await this.findQuestionBankService.execute(platformId, id);

    bank.deleted = true;
    await bank.save();
    await this.questionModel.updateMany(
      { bank: bank._id, platform: bank.platform },
      { $set: { deleted: true } },
    );
  }
}
