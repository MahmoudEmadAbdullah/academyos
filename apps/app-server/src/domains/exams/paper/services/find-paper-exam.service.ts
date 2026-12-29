import { BadRequestException, Injectable } from '@nestjs/common';
import { ExamDocument } from '../../exams/schemas/exam.schema';
import { FindExamService } from '../../exams/services/find-exam.service';
import { ExamDelivery, ExamStatus } from '@academyos/enums';

@Injectable()
export class FindPaperExamService {
  constructor(private readonly findExamService: FindExamService) {}

  async execute(
    platformId: string,
    examId: string,
    options: { published?: boolean } = {},
  ): Promise<ExamDocument> {
    const exam = await this.findExamService.execute(platformId, examId);
    if (exam.delivery !== ExamDelivery.PAPER)
      throw new BadRequestException('هذا الامتحان ليس ورقيًّا');
    if (options.published && exam.status === ExamStatus.DRAFT) {
      throw new BadRequestException(
        'يُرجى نشر الامتحان أولًا لتثبيت شكل ورقة الإجابة',
      );
    }
    return exam;
  }
}
