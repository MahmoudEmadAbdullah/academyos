import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Question,
  QuestionDocument,
} from '../../question-banks/schemas/question.schema';
import { ExamFormDocument } from '../schemas/exam-form.schema';
import { snapshotQuestion } from '../utils/snapshot-question.util';
import { FindExamService } from './find-exam.service';

@Injectable()
export class SwapFormQuestionService {
  constructor(
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
    private readonly findExamService: FindExamService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    formIndex: number,
    questionId: string,
  ): Promise<ExamFormDocument> {
    const exam = await this.findExamService.draft(platformId, examId);
    const forms = await this.findExamService.forms(exam);

    const form = forms.find((item) => item.index === formIndex);
    const at =
      form?.questions.findIndex(
        (question) => String(question._id) === questionId,
      ) ?? -1;
    if (!form || at < 0)
      throw new NotFoundException('السؤال غير موجود في النموذج');

    const current = form.questions[at];
    const original = await this.questionModel
      .findOne({ _id: current.source, platform: exam.platform })
      .select('bank');
    if (!original)
      throw new BadRequestException(
        'حُذف السؤال الأصلي من البنك. يُرجى اختيار بديل يدويًّا',
      );

    const taken = new Set(
      form.questions.map((question) => String(question.source)),
    );
    const candidates = await this.questionModel.find({
      platform: exam.platform,
      bank: original.bank,
      deleted: false,
      type: current.type,
      difficulty: current.difficulty,
    });

    const usage = new Map<string, number>();
    for (const other of forms) {
      for (const question of other.questions)
        usage.set(
          String(question.source),
          (usage.get(String(question.source)) ?? 0) + 1,
        );
    }

    const free = candidates
      .filter((question) => !taken.has(String(question._id)))
      .map((question) => ({
        question,
        used: usage.get(String(question._id)) ?? 0,
        tie: Math.random(),
      }))
      .sort((a, b) => a.used - b.used || a.tie - b.tie);
    if (!free.length)
      throw new BadRequestException(
        'لا يوجد في البنك سؤال آخر من النوع والمستوى نفسيهما',
      );

    form.questions[at] = snapshotQuestion(free[0].question);
    form.markModified('questions');
    return form.save();
  }
}
