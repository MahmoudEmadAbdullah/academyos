import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Question, QuestionDocument } from '../schemas/question.schema';
import { FindQuestionBankService } from './find-question-bank.service';
import { QuestionDifficulty, QuestionType } from '@academyos/enums';

export interface FindQuestionsInput {
  page?: number;
  limit?: number;
  type?: QuestionType;
  difficulty?: QuestionDifficulty;
  tag?: string;
  search?: string;
}

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class FindQuestionsService {
  constructor(
    @InjectModel(Question.name) private readonly model: Model<QuestionDocument>,
    private readonly findQuestionBankService: FindQuestionBankService,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(
    platformId: string,
    bankId: string,
    input: FindQuestionsInput = {},
  ) {
    const bank = await this.findQuestionBankService.execute(platformId, bankId);

    const query: FilterQuery<QuestionDocument> = {
      platform: bank.platform,
      bank: bank._id,
      deleted: false,
    };
    if (input.type) query.type = input.type;
    if (input.difficulty) query.difficulty = input.difficulty;
    if (input.tag?.trim()) query.tags = input.tag.trim();
    if (input.search?.trim())
      query.text = {
        $regex: escapeRegex(input.search.trim().slice(0, 80)),
        $options: 'i',
      };

    return this.pagination.paginate(this.model, query, {
      page: input.page,
      limit: Math.min(Math.max(input.limit ?? 20, 1), 100),
      sort: '-createdAt',
    });
  }

  byIds(platformId: string, ids: string[]): Promise<QuestionDocument[]> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return Promise.resolve([]);

    return this.model
      .find({
        _id: { $in: valid.map((id) => new Types.ObjectId(id)) },
        platform: new Types.ObjectId(platformId),
        deleted: false,
      })
      .exec();
  }
}
