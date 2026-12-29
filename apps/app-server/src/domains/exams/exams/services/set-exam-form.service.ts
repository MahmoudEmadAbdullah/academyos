import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EXAM_FORMS_MAX, EXAM_QUESTIONS_MAX } from 'src/shared/constants';
import { FindQuestionsService } from '../../question-banks/services/find-questions.service';
import { ExamForm, ExamFormDocument } from '../schemas/exam-form.schema';
import { snapshotQuestion } from '../utils/snapshot-question.util';
import { FindExamService } from './find-exam.service';

@Injectable()
export class SetExamFormService {
  constructor(
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    private readonly findExamService: FindExamService,
    private readonly findQuestionsService: FindQuestionsService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    questionIds: string[],
    index?: number | null,
  ): Promise<ExamFormDocument> {
    const exam = await this.findExamService.draft(platformId, examId);

    const ids = [...new Set(questionIds)];
    if (!ids.length)
      throw new BadRequestException('يُرجى اختيار سؤال واحد على الأقل');
    if (ids.length > EXAM_QUESTIONS_MAX)
      throw new BadRequestException(
        `الحدّ الأقصى لأسئلة النموذج ${EXAM_QUESTIONS_MAX}`,
      );

    const found = await this.findQuestionsService.byIds(platformId, ids);
    const byId = new Map(
      found.map((question) => [String(question._id), question]),
    );
    if (byId.size !== ids.length)
      throw new BadRequestException('أحد الأسئلة غير موجود في بنوك المنصّة');

    const existing = await this.findExamService.forms(exam);
    const target = index ?? existing.length;
    if (!Number.isInteger(target) || target < 0 || target > existing.length)
      throw new BadRequestException('رقم النموذج غير صالح');
    if (target >= EXAM_FORMS_MAX)
      throw new BadRequestException(`الحدّ الأقصى للنماذج ${EXAM_FORMS_MAX}`);

    const questions = ids.map((id) => snapshotQuestion(byId.get(id)!));

    return this.formModel.findOneAndUpdate(
      { exam: exam._id, index: target },
      { $set: { questions, platform: exam.platform } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ) as Promise<ExamFormDocument>;
  }
}
