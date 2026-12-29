import { BadRequestException, Injectable } from '@nestjs/common';
import { SetLessonHomeworkService } from 'src/domains/courses/courses/services/set-lesson-homework.service';
import { FindExamService } from './find-exam.service';
import { ExamKind, ExamStatus } from '@academyos/enums';

@Injectable()
export class DeleteExamService {
  constructor(
    private readonly findExamService: FindExamService,
    private readonly setLessonHomeworkService: SetLessonHomeworkService,
  ) {}

  async execute(platformId: string, examId: string): Promise<void> {
    const exam = await this.findExamService.execute(platformId, examId);
    if (exam.status === ExamStatus.PUBLISHED)
      throw new BadRequestException('يجب إغلاق الامتحان قبل حذفه');

    exam.deleted = true;
    await exam.save();
    if (exam.kind === ExamKind.HOMEWORK && exam.lesson)
      await this.setLessonHomeworkService.unlink(
        platformId,
        String(exam.lesson),
        String(exam._id),
      );
  }
}
