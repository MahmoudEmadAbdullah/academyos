import {
  courseFilter,
  currentStaffScope,
  inScope,
} from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../schemas/question-bank.schema';
import { Question, QuestionDocument } from '../schemas/question.schema';
import { QuestionDifficulty, QuestionType } from '@academyos/enums';

export interface BankSlotCount {
  type: QuestionType;
  difficulty: QuestionDifficulty;
  count: number;
}

export interface QuestionBankSummary {
  bank: QuestionBankDocument;
  questions: number;
  slots: BankSlotCount[];
}

@Injectable()
export class FindQuestionBanksService {
  constructor(
    @InjectModel(QuestionBank.name)
    private readonly bankModel: Model<QuestionBankDocument>,
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
  ) {}

  async execute(
    platformId: string,
    only?: string,
    folder?: string | null,
  ): Promise<QuestionBankSummary[]> {
    const platform = new Types.ObjectId(platformId);

    const banks = await this.bankModel
      .find({
        platform,
        deleted: false,
        ...courseFilter(currentStaffScope()),
        ...(only && Types.ObjectId.isValid(only)
          ? { _id: new Types.ObjectId(only) }
          : {}),
        ...(folder && Types.ObjectId.isValid(folder)
          ? { folder: new Types.ObjectId(folder) }
          : {}),
      })
      .sort({ createdAt: -1 });
    if (!banks.length) return [];

    const counts = await this.questionModel.aggregate<{
      _id: {
        bank: Types.ObjectId;
        type: QuestionType;
        difficulty: QuestionDifficulty;
      };
      count: number;
    }>([
      {
        $match: {
          platform,
          bank: { $in: banks.map((bank) => bank._id) },
          deleted: false,
        },
      },
      {
        $group: {
          _id: { bank: '$bank', type: '$type', difficulty: '$difficulty' },
          count: { $sum: 1 },
        },
      },
    ]);

    return banks.map((bank) => {
      const slots = counts
        .filter((row) => String(row._id.bank) === String(bank._id))
        .map((row) => ({
          type: row._id.type,
          difficulty: row._id.difficulty,
          count: row.count,
        }));
      return {
        bank,
        slots,
        questions: slots.reduce((sum, slot) => sum + slot.count, 0),
      };
    });
  }
}
