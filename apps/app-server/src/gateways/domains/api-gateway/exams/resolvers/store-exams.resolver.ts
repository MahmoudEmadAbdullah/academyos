import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  FindStudentAttemptService,
  FindStudentExamsService,
  SaveAttemptAnswerService,
  StartExamAttemptService,
  SubmitExamAttemptService,
} from 'src/domains/exams/attempts/services';
import { FindPublishedCourseService } from 'src/domains/courses/courses/services';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { ApiSaveExamAnswerInput } from '../inputs/exam.inputs';
import { revealedCropKeys, toStoreExam } from '../models/exam.mappers';
import { SignPaperCropsService } from 'src/domains/exams/paper/services';
import {
  ApiExamActionResponse,
  ApiMyExamsResponse,
  ApiStoreExamResponse,
} from '../models/exam.models';

@Resolver()
export class StoreExamsResolver {
  constructor(
    private readonly findStudentExamsService: FindStudentExamsService,
    private readonly findStudentAttemptService: FindStudentAttemptService,
    private readonly startExamAttemptService: StartExamAttemptService,
    private readonly saveAttemptAnswerService: SaveAttemptAnswerService,
    private readonly submitExamAttemptService: SubmitExamAttemptService,
    private readonly findPublishedCourseService: FindPublishedCourseService,
    private readonly signPaperCropsService: SignPaperCropsService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiMyExamsResponse, {
    name: 'myExams',
    description: 'امتحانات الطالب: الجاية والمفتوحة ونتيجة اللي فات',
  })
  async myExams(
    @Args('host') _host: string,
    @Args('course', {
      type: () => String,
      nullable: true,
      description: 'slug كورس — امتحاناته بس',
    })
    course: string | null,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiMyExamsResponse> {
    const courseId = course
      ? String(
          (
            await this.findPublishedCourseService.execute(
              student.platform,
              course,
            )
          ).course._id,
        )
      : null;
    const rows = await this.findStudentExamsService.execute(
      student.platform,
      student.platformAccount,
      courseId,
    );
    const now = new Date();

    return {
      success: true,
      message: 'تم جلب امتحاناتك',
      data: rows.map((row) =>
        toStoreExam({ exam: row.exam, attempt: row.attempt, form: null }, now),
      ),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiStoreExamResponse, {
    name: 'storeExam',
    description: 'امتحان واحد — بأسئلته لو الطالب بيمتحن',
  })
  async storeExam(
    @Args('host') _host: string,
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStoreExamResponse> {
    const context = await this.findStudentAttemptService.execute(
      student.platform,
      student.platformAccount,
      exam,
    );
    const keys = revealedCropKeys(context);
    const crops = keys.length
      ? await this.signPaperCropsService.execute(student.platform, exam, keys)
      : undefined;
    return {
      success: true,
      message: 'تم جلب الامتحان',
      data: toStoreExam(context, new Date(), crops),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiStoreExamResponse, {
    name: 'startExam',
    description: 'بدء الامتحان — أو الرجوع للمحاولة الموجودة',
  })
  async startExam(
    @Args('host') _host: string,
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStoreExamResponse> {
    const context = await this.startExamAttemptService.execute(
      student.platform,
      student.platformAccount,
      exam,
    );
    return {
      success: true,
      message: 'بدأ الامتحان',
      data: toStoreExam(context),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiExamActionResponse, {
    name: 'saveExamAnswer',
    description: 'حفظ إجابة سؤال',
  })
  async saveExamAnswer(
    @Args('host') _host: string,
    @Args('input') input: ApiSaveExamAnswerInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiExamActionResponse> {
    await this.saveAttemptAnswerService.execute(
      student.platform,
      student.platformAccount,
      input.exam,
      input,
    );
    return { success: true, message: 'تم الحفظ' };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiStoreExamResponse, {
    name: 'submitExam',
    description: 'تسليم الامتحان',
  })
  async submitExam(
    @Args('host') _host: string,
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiStoreExamResponse> {
    const context = await this.submitExamAttemptService.execute(
      student.platform,
      student.platformAccount,
      exam,
    );
    return {
      success: true,
      message: 'تم تسليم الامتحان',
      data: toStoreExam(context),
    };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiExamActionResponse, {
    name: 'reportExamBlur',
    description: 'الطالب ساب صفحة الامتحان',
  })
  async reportExamBlur(
    @Args('host') _host: string,
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiExamActionResponse> {
    await this.saveAttemptAnswerService.blur(
      student.platform,
      student.platformAccount,
      exam,
    );
    return { success: true, message: 'ok' };
  }
}
