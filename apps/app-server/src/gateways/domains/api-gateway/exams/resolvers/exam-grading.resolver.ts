import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services';
import { FindExamAttemptsService } from 'src/domains/exams/attempts/services';
import {
  FindExamService,
  GetExamStatsService,
} from 'src/domains/exams/exams/services';
import {
  ApproveAiGradesService,
  FindGradingQueueService,
  GradeAnswerService,
  RunExamAiGradingService,
} from 'src/domains/exams/grading/services';
import { SignPaperCropsService } from 'src/domains/exams/paper/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  CurrentPlatform,
  CurrentUser,
  RequirePlatformAction,
  CourseScoped,
} from 'src/gateways/shared/decorators';
import {
  ApiFindExamAttemptsInput,
  ApiGradeAnswerInput,
  ApiGradingAnswersInput,
} from '../inputs/exam.inputs';
import {
  toApiAttemptRow,
  toApiGradedAnswer,
  toApiQuestion,
} from '../models/exam.mappers';
import {
  ApiAiGradingPlanResponse,
  ApiAttemptPaperResponse,
  ApiExamActionResponse,
  ApiExamAttemptsResponse,
  ApiExamStatsResponse,
  ApiGradingAnswersResponse,
  ApiGradingQueueResponse,
} from '../models/exam.models';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class ExamGradingResolver {
  constructor(
    private readonly findExamAttemptsService: FindExamAttemptsService,
    private readonly findExamService: FindExamService,
    private readonly getExamStatsService: GetExamStatsService,
    private readonly findGradingQueueService: FindGradingQueueService,
    private readonly gradeAnswerService: GradeAnswerService,
    private readonly approveAiGradesService: ApproveAiGradesService,
    private readonly runExamAiGradingService: RunExamAiGradingService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly signPaperCropsService: SignPaperCropsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiExamAttemptsResponse, {
    name: 'examAttempts',
    description: 'نتايج الطلاب في امتحان',
  })
  async examAttempts(
    @Args('input') input: ApiFindExamAttemptsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamAttemptsResponse> {
    const platformId = String(platform._id);
    const result = await this.findExamAttemptsService.execute(
      platformId,
      input.exam,
      input,
    );

    const names = await this.findPlatformAccountNamesService.execute(
      platformId,
      result.data.map((attempt) => String(attempt.platformAccount)),
    );
    const indexOf = new Map(
      result.forms.map((form) => [String(form._id), form.index]),
    );

    return {
      success: true,
      message: 'تم جلب النتائج',
      data: result.data.map((attempt) =>
        toApiAttemptRow(
          attempt,
          indexOf.get(String(attempt.form)) ?? 0,
          names.get(String(attempt.platformAccount)) ?? null,
        ),
      ),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiAttemptPaperResponse, {
    name: 'examAttempt',
    description: 'ورقة طالب: أسئلته وإجاباته ودرجاتها',
  })
  async examAttempt(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('attempt', { type: () => ID }) attemptId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAttemptPaperResponse> {
    const platformId = String(platform._id);
    const found = await this.findExamAttemptsService.one(
      platformId,
      exam,
      attemptId,
    );
    if (!found?.form) throw new NotFoundException('ورقة الطالب غير موجودة');

    const [names, crops] = await Promise.all([
      this.findPlatformAccountNamesService.execute(platformId, [
        String(found.attempt.platformAccount),
      ]),
      this.signPaperCropsService.execute(
        platformId,
        exam,
        found.attempt.answers.map((answer) => answer.crop),
      ),
    ]);

    return {
      success: true,
      message: 'تم جلب ورقة الطالب',
      data: {
        attempt: toApiAttemptRow(
          found.attempt,
          found.form.index,
          names.get(String(found.attempt.platformAccount)) ?? null,
        ),
        questions: found.form.questions.map(toApiQuestion),
        answers: found.attempt.answers.map((answer) =>
          toApiGradedAnswer(answer, crops),
        ),
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiExamStatsResponse, {
    name: 'examStats',
    description: 'توزيع الدرجات ومقارنة النماذج وأداء كل سؤال',
  })
  async examStats(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamStatsResponse> {
    const platformId = String(platform._id);
    const stats = await this.getExamStatsService.execute(platformId, exam);
    const names = await this.findPlatformAccountNamesService.execute(
      platformId,
      stats.followUp.map((row) => row.platformAccount),
    );
    return {
      success: true,
      message: 'تم جلب تحليل الامتحان',
      data: {
        ...stats,
        followUp: stats.followUp.map((row) => ({
          ...row,
          name: names.get(row.platformAccount) ?? null,
        })),
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiGradingQueueResponse, {
    name: 'examGradingQueue',
    description: 'أسئلة المقالي وكام إجابة مستنّية في كل واحد',
  })
  async examGradingQueue(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGradingQueueResponse> {
    const rows = await this.findGradingQueueService.execute(
      String(platform._id),
      exam,
    );
    return {
      success: true,
      message: 'تم جلب طابور التصحيح',
      data: rows.map((row) => ({
        ...row,
        question: toApiQuestion(row.question),
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiGradingAnswersResponse, {
    name: 'examGradingAnswers',
    description: 'إجابات سؤال مقالي واحد',
  })
  async examGradingAnswers(
    @Args('input') input: ApiGradingAnswersInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGradingAnswersResponse> {
    const platformId = String(platform._id);
    const result = await this.findGradingQueueService.answers(
      platformId,
      input.exam,
      input.source,
      {
        page: input.page,
        limit: input.limit,
        filter: input.all ? 'all' : 'todo',
      },
    );

    const [names, crops] = await Promise.all([
      this.findPlatformAccountNamesService.execute(
        platformId,
        result.rows.map((row) => row.platformAccount),
      ),
      this.signPaperCropsService.execute(
        platformId,
        input.exam,
        result.rows.map((row) => row.answer.crop),
      ),
    ]);

    return {
      success: true,
      message: 'تم جلب الإجابات',
      question: toApiQuestion(result.question),
      data: result.rows.map((row) => ({
        attempt: row.attempt,
        name: names.get(row.platformAccount) ?? null,
        answer: toApiGradedAnswer(row.answer, crops),
      })),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiAiGradingPlanResponse, {
    name: 'examAiGradingPlan',
    description: 'تقدير تصحيح الـAI قبل التشغيل: كام إجابة وكام نداء',
  })
  async examAiGradingPlan(
    @Args('exam', { type: () => ID }) examId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAiGradingPlanResponse> {
    const exam = await this.findExamService.execute(
      String(platform._id),
      examId,
    );
    return {
      success: true,
      message: 'تقدير التصحيح',
      data: await this.runExamAiGradingService.execute(exam, { dryRun: true }),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_GRADE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiAiGradingPlanResponse, {
    name: 'runExamAiGrading',
    description: 'تشغيل تصحيح المقالي بالـAI للي لسه من غير درجة',
  })
  async runExamAiGrading(
    @Args('exam', { type: () => ID }) examId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAiGradingPlanResponse> {
    const exam = await this.findExamService.execute(
      String(platform._id),
      examId,
    );
    const data = await this.runExamAiGradingService.execute(exam);
    return {
      success: true,
      message: data.calls
        ? `أُرسلت ${data.unique} إجابة للتصحيح`
        : 'لا توجد إجابات للتصحيح',
      data,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_GRADE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'gradeExamAnswer',
    description: 'درجة إجابة — تصحيح يدوي أو موافقة أو تعديل',
  })
  async gradeExamAnswer(
    @Args('input') input: ApiGradeAnswerInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiExamActionResponse> {
    await this.gradeAnswerService.execute(
      String(platform._id),
      input.exam,
      input.attempt,
      input.question,
      input,
      userId,
    );
    return { success: true, message: 'تم حفظ الدرجة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_GRADE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'approveAiGrades',
    description: 'موافقة على اقتراحات الـAI — لسؤال أو للامتحان كله',
  })
  async approveAiGrades(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('source', { type: () => ID, nullable: true }) source: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiExamActionResponse> {
    const count = await this.approveAiGradesService.execute(
      String(platform._id),
      exam,
      userId,
      source,
    );
    return { success: true, message: `تم اعتماد ${count} درجة` };
  }
}
