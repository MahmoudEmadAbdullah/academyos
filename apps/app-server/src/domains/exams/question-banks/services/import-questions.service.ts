import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { QUESTION_IMPORT_MAX_ROWS } from 'src/shared/constants';
import { Question, QuestionDocument } from '../schemas/question.schema';
import {
  NormalizedQuestion,
  normalizeQuestion,
} from '../utils/normalize-question.util';
import { ImportRow, parseImportRow } from '../utils/parse-import-row.util';
import { FindQuestionBankService } from './find-question-bank.service';

export interface ImportRowIssue {
  row: number;
  errors: string[];
}

export interface QuestionImportReport {
  total: number;
  valid: number;
  duplicates: number[];
  issues: ImportRowIssue[];
  imported: number;
}

@Injectable()
export class ImportQuestionsService {
  constructor(
    @InjectModel(Question.name) private readonly model: Model<QuestionDocument>,
    private readonly findQuestionBankService: FindQuestionBankService,
  ) {}

  async execute(
    platformId: string,
    bankId: string,
    rows: ImportRow[],
    options: { apply: boolean; skipDuplicates: boolean },
  ): Promise<QuestionImportReport> {
    const bank = await this.findQuestionBankService.execute(platformId, bankId);

    if (!rows.length) throw new BadRequestException('الملف لا يحتوي على أسئلة');
    if (rows.length > QUESTION_IMPORT_MAX_ROWS) {
      throw new BadRequestException(
        `الحدّ الأقصى للصفوف في المرّة الواحدة ${QUESTION_IMPORT_MAX_ROWS}`,
      );
    }

    const issues: ImportRowIssue[] = [];
    const parsed: Array<{ row: number; question: NormalizedQuestion }> = [];

    rows.forEach((row, index) => {
      const { question, errors } = normalizeQuestion(parseImportRow(row));
      const number = row.row ?? index + 2;
      if (question) parsed.push({ row: number, question });
      else issues.push({ row: number, errors });
    });

    const existing = new Set(
      (
        await this.model
          .find({
            bank: bank._id,
            deleted: false,
            textKey: { $in: parsed.map((item) => item.question.textKey) },
          })
          .select('textKey')
          .lean()
      ).map((item) => item.textKey),
    );

    const duplicates: number[] = [];
    const fresh: NormalizedQuestion[] = [];
    for (const item of parsed) {
      if (existing.has(item.question.textKey)) {
        duplicates.push(item.row);
        if (options.skipDuplicates) continue;
      }
      existing.add(item.question.textKey);
      fresh.push(item.question);
    }

    if (options.apply && issues.length) {
      throw new BadRequestException(
        `يحتوي الملف على ${issues.length} صف به أخطاء، ولم يُضف أي سؤال. يُرجى تصحيح الصفوف ثم رفع الملف مرّة أخرى.`,
      );
    }

    if (options.apply && fresh.length) {
      await this.model.insertMany(
        fresh.map((question) => ({
          ...question,
          platform: bank.platform,
          bank: bank._id,
        })),
      );
    }

    return {
      total: rows.length,
      valid: fresh.length,
      duplicates,
      issues: issues.slice(0, 200),
      imported: options.apply ? fresh.length : 0,
    };
  }
}
