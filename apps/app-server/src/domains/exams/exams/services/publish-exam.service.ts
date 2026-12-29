import { BadRequestException, Injectable } from '@nestjs/common';
import { PAPER_ESSAY_LINES_DEFAULT } from 'src/shared/constants';
import { SetLessonHomeworkService } from 'src/domains/courses/courses/services/set-lesson-homework.service';
import {
  layoutPaperSheet,
  PaperLayoutError,
} from '../../paper/utils/paper-layout.util';
import { ExamEvents } from 'src/domains/events/events/emitters';
import { ExamDocument } from '../schemas/exam.schema';
import { FindExamService } from './find-exam.service';
import { ExamDelivery, ExamKind, ExamResultPolicy, ExamStatus } from '@academyos/enums';

@Injectable()
export class PublishExamService {
  constructor(
    private readonly findExamService: FindExamService,
    private readonly examEvents: ExamEvents,
    private readonly setLessonHomeworkService: SetLessonHomeworkService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    userId?: string | null,
  ): Promise<ExamDocument> {
    const exam = await this.findExamService.draft(platformId, examId);
    const forms = await this.findExamService.forms(exam);

    if (!forms.length || forms.some((form) => !form.questions.length)) {
      throw new BadRequestException(
        'يحتاج الامتحان إلى نموذج واحد على الأقل يحتوي على أسئلة',
      );
    }
    const paper = exam.delivery === ExamDelivery.PAPER;
    if (!paper) {
      if (!exam.opensAt || !exam.closesAt)
        throw new BadRequestException('يُرجى تحديد موعد الفتح وموعد الإغلاق');
      if (exam.closesAt <= new Date())
        throw new BadRequestException('موعد الإغلاق قد مضى');
    }

    if (exam.resultPolicy === ExamResultPolicy.SCHEDULED && !exam.releaseAt)
      throw new BadRequestException('يُرجى تحديد موعد إعلان النتيجة');

    const totals = new Set(
      forms.map((form) =>
        form.questions.reduce((sum, question) => sum + question.score, 0),
      ),
    );
    if (totals.size > 1)
      throw new BadRequestException(
        'مجموع الدرجات يختلف بين النماذج، ويجب أن يتساوى قبل النشر',
      );

    if (paper) {
      for (const form of forms) {
        try {
          form.paperLayout = layoutPaperSheet(
            form.questions,
            exam.paper?.essayLines ?? PAPER_ESSAY_LINES_DEFAULT,
          );
        } catch (error) {
          if (error instanceof PaperLayoutError)
            throw new BadRequestException(error.message);
          throw error;
        }
      }
      await Promise.all(forms.map((form) => form.save()));
    }

    if (exam.kind === ExamKind.HOMEWORK) {
      if (!exam.course || !exam.lesson)
        throw new BadRequestException('يُرجى اختيار الكورس والدرس للواجب');
      const linked = await this.setLessonHomeworkService.link(
        platformId,
        String(exam.lesson),
        String(exam._id),
      );
      if (!linked)
        throw new BadRequestException('هذا الدرس له واجب منشور بالفعل');
    }

    exam.status = ExamStatus.PUBLISHED;
    await exam.save();

    this.examEvents.published(exam, userId);
    return exam;
  }
}
