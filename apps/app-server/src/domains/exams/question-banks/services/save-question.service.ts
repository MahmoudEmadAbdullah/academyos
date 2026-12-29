import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Question, QuestionDocument } from '../schemas/question.schema';
import {
  QuestionDraft,
  normalizeQuestion,
} from '../utils/normalize-question.util';
import { FindQuestionBankService } from './find-question-bank.service';

@Injectable()
export class SaveQuestionService {
  constructor(
    @InjectModel(Question.name) private readonly model: Model<QuestionDocument>,
    private readonly findQuestionBankService: FindQuestionBankService,
  ) {}

  async execute(
    platformId: string,
    bankId: string,
    id: string | null,
    draft: QuestionDraft,
  ): Promise<QuestionDocument> {
    const bank = await this.findQuestionBankService.execute(platformId, bankId);

    const { question, errors } = normalizeQuestion(draft);
    if (!question)
      throw new BadRequestException(errors[0] ?? 'السؤال غير صالح');

    if (!id)
      return this.model.create({
        ...question,
        platform: bank.platform,
        bank: bank._id,
      });

    const existing = Types.ObjectId.isValid(id)
      ? await this.model.findOne({
          _id: new Types.ObjectId(id),
          platform: bank.platform,
          bank: bank._id,
          deleted: false,
        })
      : null;
    if (!existing) throw new NotFoundException('السؤال غير موجود');

    existing.set(question);
    return existing.save();
  }
}
