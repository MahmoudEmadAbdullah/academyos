import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  CloseExamService,
  DeleteExamFormService,
  DeleteExamService,
  FindExamService,
  FindExamsService,
  GenerateExamFormsService,
  ManageExamResultsService,
  PublishExamService,
  SaveExamService,
  SetExamFormService,
  SwapFormQuestionService,
} from 'src/domains/exams/exams/services';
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
  ApiSaveExamInput,
  ApiSetExamFormInput,
  ApiVoidQuestionInput,
} from '../inputs/exam.inputs';
import { toApiExam, toApiExamForm } from '../models/exam.mappers';
import {
  ApiExamActionResponse,
  ApiExamResponse,
  ApiExamsResponse,
  ApiGenerateFormsResponse,
} from '../models/exam.models';
import { ExamKind, PlatformAction } from '@academyos/enums';

@Resolver()
export class ExamsResolver {
  constructor(
    private readonly findExamsService: FindExamsService,
    private readonly findExamService: FindExamService,
    private readonly saveExamService: SaveExamService,
    private readonly deleteExamService: DeleteExamService,
    private readonly generateExamFormsService: GenerateExamFormsService,
    private readonly setExamFormService: SetExamFormService,
    private readonly deleteExamFormService: DeleteExamFormService,
    private readonly swapFormQuestionService: SwapFormQuestionService,
    private readonly publishExamService: PublishExamService,
    private readonly closeExamService: CloseExamService,
    private readonly manageExamResultsService: ManageExamResultsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiExamsResponse, {
    name: 'exams',
    description: 'امتحانات المنصّة بأرقامها',
  })
  async exams(
    @CurrentPlatform() platform: PlatformDocument,
    @Args('kind', {
      type: () => ExamKind,
      nullable: true,
      description: 'امتحانات بس أو واجبات بس — الغايب = الكل',
    })
    kind: ExamKind | null,
    @Args('lesson', {
      type: () => ID,
      nullable: true,
      description: 'واجب درس بعينه',
    })
    lesson: string | null,
  ): Promise<ApiExamsResponse> {
    const rows = await this.findExamsService.execute(
      String(platform._id),
      undefined,
      { kind, lesson },
    );
    return {
      success: true,
      message: 'تم جلب الامتحانات',
      data: rows.map((row) => toApiExam(row.exam, row.counts)),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiExamResponse, {
    name: 'exam',
    description: 'امتحان بنماذجه — الأسئلة بإجاباتها',
  })
  async exam(
    @Args('exam', { type: () => ID }) examId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamResponse> {
    const [row] = await this.findExamsService.execute(
      String(platform._id),
      examId,
    );
    if (!row) throw new NotFoundException('الامتحان غير موجود');

    const forms = await this.findExamService.forms(row.exam);
    return {
      success: true,
      message: 'تم جلب الامتحان',
      data: {
        exam: toApiExam(row.exam, row.counts),
        forms: forms.map(toApiExamForm),
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'saveExam',
    description: 'إنشاء امتحان أو تعديل مسوّدته',
  })
  async saveExam(
    @Args('input') input: ApiSaveExamInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiExamActionResponse> {
    const exam = await this.saveExamService.execute(
      String(platform._id),
      input.exam ?? null,
      input,
      userId,
    );
    return {
      success: true,
      message: input.exam ? 'تم حفظ الامتحان' : 'تم إنشاء الامتحان',
      id: String(exam._id),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, { name: 'deleteExam' })
  async deleteExam(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.deleteExamService.execute(String(platform._id), exam);
    return { success: true, message: 'تم حذف الامتحان' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiGenerateFormsResponse, {
    name: 'generateExamForms',
    description:
      'توليد النماذج من المخطّط — بيبدّل الموجود. shortages مش فاضية = مفيش توليد',
  })
  async generateExamForms(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiGenerateFormsResponse> {
    const result = await this.generateExamFormsService.execute(
      String(platform._id),
      exam,
    );
    return {
      success: !result.shortages.length,
      message: result.shortages.length
        ? 'أسئلة البنك لا تكفي لمخطّط الامتحان'
        : `تم توليد ${result.forms.length} نموذج`,
      forms: result.forms.length,
      shortages: result.shortages.map((item) => ({
        ...item,
        difficulty: item.difficulty ?? null,
        bank: item.bank ?? null,
      })),
      overlap: result.overlap,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'setExamForm',
    description: 'نموذج يدوي — إنشاء أو استبدال',
  })
  async setExamForm(
    @Args('input') input: ApiSetExamFormInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    const form = await this.setExamFormService.execute(
      String(platform._id),
      input.exam,
      input.questions,
      input.index,
    );
    return { success: true, message: 'تم حفظ النموذج', id: String(form._id) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, { name: 'deleteExamForm' })
  async deleteExamForm(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('index', { type: () => Int }) index: number,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.deleteExamFormService.execute(String(platform._id), exam, index);
    return { success: true, message: 'تم حذف النموذج' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'swapExamFormQuestion',
    description: 'تبديل سؤال في نموذج بسؤال تاني من نفس النوع والمستوى',
  })
  async swapExamFormQuestion(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('index', { type: () => Int }) index: number,
    @Args('question', { type: () => ID }) question: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.swapFormQuestionService.execute(
      String(platform._id),
      exam,
      index,
      question,
    );
    return { success: true, message: 'تم استبدال السؤال' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'publishExam',
    description: 'نشر — النماذج والإعدادات بتتقفل بعده',
  })
  async publishExam(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiExamActionResponse> {
    await this.publishExamService.execute(String(platform._id), exam, userId);
    return { success: true, message: 'تم نشر الامتحان' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'closeExam',
    description: 'قفل دلوقتي — المحاولات المفتوحة بتتسلّم',
  })
  async closeExam(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.closeExamService.execute(String(platform._id), exam);
    return { success: true, message: 'تم إغلاق الامتحان' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'extendExam',
    description: 'تمديد وقت القفل',
  })
  async extendExam(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('closesAt', { type: () => Date }) closesAt: Date,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.manageExamResultsService.extend(
      String(platform._id),
      exam,
      new Date(closesAt),
    );
    return { success: true, message: 'تم تمديد الامتحان' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_RESULTS)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'releaseExamResults',
    description: 'إعلان النتيجة للطلاب',
  })
  async releaseExamResults(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.manageExamResultsService.release(String(platform._id), exam);
    return { success: true, message: 'تم إعلان النتيجة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_RESULTS)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'scheduleExamResults',
    description: 'ميعاد إعلان النتيجة — أو null يرجّعها «بإعلان المدرّس»',
  })
  async scheduleExamResults(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('releaseAt', { type: () => Date, nullable: true })
    releaseAt: Date | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.manageExamResultsService.schedule(
      String(platform._id),
      exam,
      releaseAt ? new Date(releaseAt) : null,
    );
    return {
      success: true,
      message: releaseAt
        ? 'تم تحديد موعد إعلان النتيجة'
        : 'تم إلغاء موعد الإعلان',
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_RESULTS)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'withdrawExamResults',
    description: 'سحب إعلان النتيجة بسبب — بصلاحية لوحدها',
  })
  async withdrawExamResults(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('reason') reason: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiExamActionResponse> {
    await this.manageExamResultsService.withdraw(
      String(platform._id),
      exam,
      reason,
      userId,
    );
    return { success: true, message: 'تم سحب إعلان النتيجة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_GRADE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'voidExamQuestion',
    description: 'إلغاء سؤال أو الرجوع في إلغائه',
  })
  async voidExamQuestion(
    @Args('input') input: ApiVoidQuestionInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.manageExamResultsService.voidQuestion(
      String(platform._id),
      input.exam,
      input.source,
      input.policy ?? null,
    );
    return {
      success: true,
      message: input.policy ? 'تم إلغاء السؤال' : 'تم الرجوع في الإلغاء',
    };
  }
}
