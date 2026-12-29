import { BadRequestException, Injectable } from '@nestjs/common';
import {
  FindStudentAttemptService,
  StudentAttemptContext,
} from './find-student-attempt.service';
import { SettleAttemptService } from './settle-attempt.service';

@Injectable()
export class SubmitExamAttemptService {
  constructor(
    private readonly findStudentAttemptService: FindStudentAttemptService,
    private readonly settleAttemptService: SettleAttemptService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    examId: string,
  ): Promise<StudentAttemptContext> {
    const context = await this.findStudentAttemptService.execute(
      platformId,
      platformAccountId,
      examId,
    );
    if (!context.attempt || !context.form)
      throw new BadRequestException('يُرجى بدء الامتحان أولًا');

    await this.settleAttemptService.submit(
      context.attempt,
      context.form,
      context.exam,
    );
    return context;
  }
}
