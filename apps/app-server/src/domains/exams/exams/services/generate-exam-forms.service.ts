import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Question,
  QuestionDocument,
} from '../../question-banks/schemas/question.schema';
import { ExamForm, ExamFormDocument } from '../schemas/exam-form.schema';
import { SlotShortage, buildExamForms } from '../utils/build-exam-forms.util';
import { snapshotQuestion } from '../utils/snapshot-question.util';
import { blueprintBanks } from '../utils/blueprint.util';
import { FindExamService } from './find-exam.service';

export interface GeneratedForms {
  forms: ExamFormDocument[];
  shortages: SlotShortage[];
  overlap: number;
}

@Injectable()
export class GenerateExamFormsService {
  constructor(
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    private readonly findExamService: FindExamService,
  ) {}

  async execute(platformId: string, examId: string): Promise<GeneratedForms> {
    const exam = await this.findExamService.draft(platformId, examId);
    const { slots, forms: count, tags } = exam.blueprint;
    const banks = blueprintBanks(exam.blueprint);

    if (!banks.length)
      throw new BadRequestException('يُرجى اختيار بنك الأسئلة أولًا');
    if (!slots.length)
      throw new BadRequestException('حدّد عدد الأسئلة في المخطّط');

    const questions = await this.questionModel.find({
      platform: exam.platform,
      bank: { $in: banks },
      deleted: false,
      ...(tags.length ? { tags: { $in: tags } } : {}),
    });

    const built = buildExamForms(
      questions.map((question) => ({
        id: String(question._id),
        type: question.type,
        difficulty: question.difficulty,
        bank: String(question.bank),
      })),
      slots.map((slot) => ({
        type: slot.type,
        difficulty: slot.difficulty ?? null,
        bank: slot.bank ? String(slot.bank) : null,
        count: slot.count,
      })),
      count,
    );
    if (built.shortages.length)
      return { forms: [], shortages: built.shortages, overlap: 0 };

    const byId = new Map(
      questions.map((question) => [String(question._id), question]),
    );

    await this.formModel.deleteMany({
      exam: exam._id,
      platform: exam.platform,
    });
    const forms = await this.formModel.insertMany(
      built.forms.map((ids, index) => ({
        platform: exam.platform,
        exam: exam._id,
        index,
        questions: ids.map((id) => snapshotQuestion(byId.get(id)!)),
      })),
    );

    return {
      forms: forms as unknown as ExamFormDocument[],
      shortages: [],
      overlap: built.overlap,
    };
  }
}
