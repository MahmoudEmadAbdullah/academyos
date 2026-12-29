import { UseGuards } from '@nestjs/common';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import {
  CreateLessonBanksService,
  CreateQuestionImportUploadService,
  DeleteQuestionBankFolderService,
  FindQuestionBankFoldersService,
  SaveQuestionBankFolderService,
  DeleteQuestionBankService,
  DeleteQuestionsService,
  FindQuestionBanksService,
  FindQuestionsService,
  ImportQuestionsFileService,
  ImportQuestionsService,
  SaveQuestionBankService,
  SaveQuestionService,
} from 'src/domains/exams/question-banks/services';
import {
  QUESTION_TEMPLATE_FILENAME,
  buildQuestionTemplate,
} from 'src/domains/exams/question-banks/utils/build-question-template.util';
import { FindPlatformCourseService, GetCourseOutlineService } from 'src/domains/courses/courses/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  CurrentPlatform,
  RequireFeature,
  RequirePlatformAction,
  CourseScoped,
} from 'src/gateways/shared/decorators';
import {
  ApiCreateLessonBanksInput,
  ApiCreateQuestionImportUploadInput,
  ApiSaveQuestionBankFolderInput,
  ApiFindQuestionsInput,
  ApiImportQuestionsFileInput,
  ApiImportQuestionsInput,
  ApiSaveQuestionBankInput,
  ApiSaveQuestionInput,
} from '../inputs/exam.inputs';
import { toApiQuestion } from '../models/exam.mappers';
import {
  ApiExamActionResponse,
  ApiAssessmentCurriculumResponse,
  ApiLessonBanksResponse,
  ApiQuestionBankFoldersResponse,
  ApiQuestionBanksResponse,
  ApiQuestionImportResponse,
  ApiQuestionImportTemplateResponse,
  ApiQuestionImportUploadResponse,
  ApiQuestionsResponse,
} from '../models/exam.models';

import { GetBankPracticeStatsService } from 'src/domains/exams/practice/services';
import { RetentionSettingsService } from 'src/domains/retention/services';
import {
  ApiBankPracticeStatsResponse,
  ApiPracticeReminderResponse,
} from '../models/practice.models';
import { QUESTION_IMPORT_MIME } from '@academyos/constants';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class QuestionBanksResolver {
  constructor(
    private readonly findQuestionBanksService: FindQuestionBanksService,
    private readonly saveQuestionBankService: SaveQuestionBankService,
    private readonly deleteQuestionBankService: DeleteQuestionBankService,
    private readonly findQuestionsService: FindQuestionsService,
    private readonly saveQuestionService: SaveQuestionService,
    private readonly deleteQuestionsService: DeleteQuestionsService,
    private readonly importQuestionsService: ImportQuestionsService,
    private readonly createQuestionImportUploadService: CreateQuestionImportUploadService,
    private readonly importQuestionsFileService: ImportQuestionsFileService,
    private readonly getBankPracticeStatsService: GetBankPracticeStatsService,
    private readonly retentionSettingsService: RetentionSettingsService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
    private readonly findQuestionBankFoldersService: FindQuestionBankFoldersService,
    private readonly saveQuestionBankFolderService: SaveQuestionBankFolderService,
    private readonly deleteQuestionBankFolderService: DeleteQuestionBankFolderService,
    private readonly createLessonBanksService: CreateLessonBanksService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly getCourseOutlineService: GetCourseOutlineService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiBankPracticeStatsResponse, {
    name: 'bankPracticeStats',
    description:
      'أرقام التدريب على بنك — مجمّعة: كام طالب، نسبة الصح، وأصعب الأسئلة والأبواب',
  })
  async bankPracticeStats(
    @Args('bank', { type: () => ID }) bank: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiBankPracticeStatsResponse> {
    const [stats, settings] = await Promise.all([
      this.getBankPracticeStatsService.execute(String(platform._id), bank),
      this.retentionSettingsService.execute(String(platform._id)),
    ]);
    return {
      success: true,
      message: 'تم جلب أرقام التدريب',
      stats,
      remind: settings.practiceRemind,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @Mutation(() => ApiPracticeReminderResponse, {
    name: 'savePracticeReminder',
    description: 'تشغيل أو إيقاف بريد «تدريب اليوم بانتظارك» لطلاب المنصّة',
  })
  async savePracticeReminder(
    @Args('enabled', { type: () => Boolean }) enabled: boolean,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPracticeReminderResponse> {
    const settings = await this.retentionSettingsService.save(
      String(platform._id),
      { practiceRemind: enabled },
    );
    return {
      success: true,
      message: settings.practiceRemind
        ? 'تم تفعيل تذكير التدريب'
        : 'تم إيقاف تذكير التدريب',
      remind: settings.practiceRemind,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiQuestionBanksResponse, {
    name: 'questionBanks',
    description: 'بنوك المنصّة بعدد أسئلة كل خانة',
  })
  async questionBanks(
    @Args('bank', { type: () => ID, nullable: true }) bank: string | null,
    @CurrentPlatform() platform: PlatformDocument,
    @Args('folder', {
      type: () => ID,
      nullable: true,
      description: 'بنوك تصنيف واحد',
    })
    folder?: string | null,
  ): Promise<ApiQuestionBanksResponse> {
    const rows = await this.findQuestionBanksService.execute(
      String(platform._id),
      bank ?? undefined,
      folder ?? null,
    );
    return {
      success: true,
      message: 'تم جلب بنوك الأسئلة',
      data: rows.map((row) => ({
        _id: String(row.bank._id),
        name: row.bank.name,
        description: row.bank.description ?? null,
        questions: row.questions,
        slots: row.slots,
        practiceEnabled: Boolean(row.bank.practiceEnabled),
        practiceCourse: row.bank.practiceCourse
          ? String(row.bank.practiceCourse)
          : null,
        course: row.bank.course ? String(row.bank.course) : null,
        folder: row.bank.folder ? String(row.bank.folder) : null,
        lessons: (row.bank.lessons ?? []).map(String),
        createdAt: row.bank.createdAt,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Query(() => ApiQuestionsResponse, {
    name: 'questions',
    description: 'أسئلة بنك — بإجاباتها',
  })
  async questions(
    @Args('input') input: ApiFindQuestionsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiQuestionsResponse> {
    const result = await this.findQuestionsService.execute(
      String(platform._id),
      input.bank,
      input,
    );
    return {
      success: true,
      message: 'تم جلب الأسئلة',
      data: result.data.map(toApiQuestion),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'saveQuestionBank',
    description: 'إنشاء بنك أو تعديله',
  })
  async saveQuestionBank(
    @Args('input') input: ApiSaveQuestionBankInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    if (input.practiceEnabled === true) {
      await this.platformEntitlementsService.requireFeature(
        platform,
        'daily_practice',
      );
    }
    const bank = await this.saveQuestionBankService.execute(
      String(platform._id),
      input.bank ?? null,
      input,
    );
    return {
      success: true,
      message: input.bank ? 'تم حفظ البنك' : 'تم إنشاء البنك',
      id: String(bank._id),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindQuestionBankFolderService · FindPlatformCourseService · FindLessonService (currentStaffScope)',
  )
  @Query(() => ApiQuestionBankFoldersResponse, {
    name: 'questionBankFolders',
    description: 'تصنيفات بنوك الأسئلة بأرقامها',
  })
  async questionBankFolders(
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiQuestionBankFoldersResponse> {
    const rows = await this.findQuestionBankFoldersService.execute(
      String(platform._id),
    );
    return {
      success: true,
      message: 'تم جلب التصنيفات',
      data: rows.map((row) => ({
        _id: String(row.folder._id),
        name: row.folder.name,
        description: row.folder.description ?? null,
        course: row.folder.course ? String(row.folder.course) : null,
        courseTitle: row.courseTitle,
        banks: row.banks,
        questions: row.questions,
        lessonsCovered: row.lessonsCovered,
        lessonsTotal: row.lessonsTotal,
        practice: row.practice,
        updatedAt: row.folder.updatedAt ?? null,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped('التقييد ضمني: FindPlatformCourseService (currentStaffScope)')
  @Query(() => ApiAssessmentCurriculumResponse, { name: 'assessmentCurriculum', description: 'وحدات الكورس ودروسه بأسمائها للتقييم' })
  async assessmentCurriculum(
    @Args('course', { type: () => ID }) courseId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAssessmentCurriculumResponse> {
    const course = await this.findPlatformCourseService.execute(String(platform._id), courseId);
    const outline = await this.getCourseOutlineService.execute(course._id as never);
    return {
      success: true,
      message: 'تم جلب الدروس',
      sections: outline.sections.map((section) => ({
        _id: String(section._id),
        parent: section.parent ? String(section.parent) : null,
        title: section.title,
        position: section.position,
      })),
      lessons: outline.lessons.map((lesson) => ({
        _id: String(lesson._id),
        section: lesson.section ? String(lesson.section) : null,
        title: lesson.title,
        position: lesson.position,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindQuestionBankFolderService · FindPlatformCourseService · FindLessonService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'saveQuestionBankFolder',
    description: 'إنشاء تصنيف بنوك أو تعديل اسمه',
  })
  async saveQuestionBankFolder(
    @Args('input') input: ApiSaveQuestionBankFolderInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    const folder = await this.saveQuestionBankFolderService.execute(
      String(platform._id),
      input.folder ?? null,
      input,
    );
    return {
      success: true,
      message: input.folder ? 'تم حفظ التصنيف' : 'تم إنشاء التصنيف',
      id: String(folder._id),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindQuestionBankFolderService · FindPlatformCourseService · FindLessonService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'deleteQuestionBankFolder',
    description: 'حذف تصنيف فاضي',
  })
  async deleteQuestionBankFolder(
    @Args('folder', { type: () => ID }) folder: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.deleteQuestionBankFolderService.execute(
      String(platform._id),
      folder,
    );
    return { success: true, message: 'تم حذف التصنيف' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindQuestionBankFolderService · FindPlatformCourseService · FindLessonService (currentStaffScope)',
  )
  @Mutation(() => ApiLessonBanksResponse, {
    name: 'createLessonBanks',
    description: 'بنك لكل درس مختار في تصنيف كورسه',
  })
  async createLessonBanks(
    @Args('input') input: ApiCreateLessonBanksInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiLessonBanksResponse> {
    const created = await this.createLessonBanksService.execute(
      String(platform._id),
      input.folder,
      input.lessons,
    );
    return {
      success: true,
      message: created
        ? `تم إنشاء ${created} بنك`
        : 'كل الدروس المختارة لها بنوك بالفعل',
      created,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'deleteQuestionBank',
    description: 'حذف بنك وأسئلته',
  })
  async deleteQuestionBank(
    @Args('bank', { type: () => ID }) bank: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.deleteQuestionBankService.execute(String(platform._id), bank);
    return { success: true, message: 'تم حذف البنك' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'saveQuestion',
    description: 'إنشاء سؤال أو تعديله',
  })
  async saveQuestion(
    @Args('input') input: ApiSaveQuestionInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    const question = await this.saveQuestionService.execute(
      String(platform._id),
      input.bank,
      input.question ?? null,
      input,
    );
    return {
      success: true,
      message: input.question ? 'تم حفظ السؤال' : 'تم إضافة السؤال',
      id: String(question._id),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'deleteQuestions',
    description: 'حذف أسئلة',
  })
  async deleteQuestions(
    @Args('questions', { type: () => [ID] }) questions: string[],
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    const count = await this.deleteQuestionsService.execute(
      String(platform._id),
      questions,
    );
    return { success: true, message: `تم حذف ${count} سؤال` };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiQuestionImportResponse, {
    name: 'importQuestions',
    description: 'استيراد أسئلة من شيت — apply:false معاينة من غير كتابة',
  })
  async importQuestions(
    @Args('input') input: ApiImportQuestionsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiQuestionImportResponse> {
    const data = await this.importQuestionsService.execute(
      String(platform._id),
      input.bank,
      input.rows,
      {
        apply: input.apply,
        skipDuplicates: input.skipDuplicates,
      },
    );
    return {
      success: true,
      message: input.apply
        ? `تم استيراد ${data.imported} سؤال`
        : 'معاينة الاستيراد',
      data,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped('قالب الشيت ثابت — مافيهوش بيانات منصّة')
  @Query(() => ApiQuestionImportTemplateResponse, {
    name: 'questionImportTemplate',
    description: 'قالب إكسيل لاستيراد الأسئلة — بفحص جوّه الملف وورقة تعليمات',
  })
  async questionImportTemplate(): Promise<ApiQuestionImportTemplateResponse> {
    const buffer = await buildQuestionTemplate();
    return {
      success: true,
      message: 'قالب الاستيراد',
      data: {
        filename: QUESTION_TEMPLATE_FILENAME,
        mimetype: QUESTION_IMPORT_MIME,
        content: buffer.toString('base64'),
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiQuestionImportUploadResponse, {
    name: 'createQuestionImportUpload',
    description: 'رابط رفع موقّع لشيت أسئلة',
  })
  async createQuestionImportUpload(
    @Args('input') input: ApiCreateQuestionImportUploadInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiQuestionImportUploadResponse> {
    const slot = await this.createQuestionImportUploadService.execute(
      String(platform._id),
      input.bank,
      input,
    );
    return {
      success: true,
      message: 'ارفع الملف على الرابط',
      data: {
        uploadUrl: slot.uploadUrl,
        key: slot.key,
        expiresInSec: slot.expiresInSec,
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @CourseScoped(
    'التقييد ضمني: FindExamService · FindQuestionBankService · FindPlatformCourseService (currentStaffScope)',
  )
  @Mutation(() => ApiQuestionImportResponse, {
    name: 'importQuestionsFile',
    description:
      'استيراد من الشيت المرفوع — apply:false معاينة، وبنفس المفتاح apply:true للتنفيذ',
  })
  async importQuestionsFile(
    @Args('input') input: ApiImportQuestionsFileInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiQuestionImportResponse> {
    const data = await this.importQuestionsFileService.execute(
      String(platform._id),
      input.bank,
      input.key,
      {
        apply: input.apply,
        skipDuplicates: input.skipDuplicates,
      },
    );
    return {
      success: true,
      message: input.apply
        ? `تم استيراد ${data.imported} سؤال`
        : 'معاينة الاستيراد',
      data,
    };
  }
}
