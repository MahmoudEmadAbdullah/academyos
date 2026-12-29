import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services';
import {
  CreatePaperScanUploadService,
  EnsureStudentCodesService,
  FindPaperExamService,
  FindPaperMarksQueueService,
  FindPaperRosterService,
  FindPaperOverviewService,
  FindPaperProgressService,
  ManageLooseSheetsService,
  ManagePaperScanLinksService,
  PreparePaperBlankSheetsService,
  PreparePaperSheetsService,
  RegisterPaperScansService,
  ResolvePaperMarkService,
  SignPaperCropsService,
} from 'src/domains/exams/paper/services';
import { SetPaperAiReadingService } from 'src/domains/exams/paper/grading/services';
import { PaperScanDocument } from 'src/domains/exams/paper/schemas/paper-scan.schema';
import {
  BUBBLE_RADIUS,
  BUBBLE_ROW_HEIGHT,
  CODE_CELLS,
  MARKER_CENTERS,
  MARKER_SIZE,
  NAME_BOX,
  PAGE,
  STUDENT_CODE_AREA,
  STUDENT_CODE_ROWS,
  STUDENT_CODE_WRITE_BOXES,
} from 'src/domains/exams/paper/utils/paper-layout.util';
import { layoutOfSheet } from 'src/domains/exams/paper/utils/sheet-layout.util';
import {
  encodeSheetCode,
  formatSheetCode,
} from 'src/domains/exams/paper/utils/sheet-code.util';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  CurrentPlatform,
  CurrentUser,
  RequireFeature,
  RequirePlatformAction,
  CourseScoped,
} from 'src/gateways/shared/decorators';
import {
  ApiAssignPaperSheetInput,
  ApiCreatePaperScanUploadInput,
  ApiPreparePaperBlankSheetsInput,
  ApiPaperMarksInput,
  ApiPaperScanLinkRegisterInput,
  ApiPaperScanLinkUploadInput,
  ApiPreparePaperSheetsInput,
  ApiRegisterPaperScansInput,
  ApiResolvePaperMarkInput,
  ApiSetPaperAiReadingInput,
} from '../inputs/exam.inputs';
import {
  toApiExam,
  toApiGradedAnswer,
  toApiQuestion,
} from '../models/exam.mappers';
import { ApiExamActionResponse } from '../models/exam.models';
import {
  ApiPaperLooseCopiesResponse,
  ApiPaperMarksResponse,
  ApiPaperOverviewResponse,
  ApiPaperReviewCountResponse,
  ApiPaperProgressResponse,
  ApiPaperScanLinkInfoResponse,
  ApiPaperScanLinkResponse,
  ApiPaperScan,
  ApiPaperScansResponse,
  ApiPaperSheetsResponse,
  ApiPaperStudentCodesResponse,
  ApiPaperUploadUrlResponse,
} from '../models/paper.models';
import { PlatformAction } from '@academyos/enums';

const toApiScan = (
  scan: PaperScanDocument,
  names: Map<string, string>,
): ApiPaperScan => ({
  _id: String(scan._id),
  mimetype: scan.mimetype,
  sizeInBytes: scan.sizeInBytes,
  status: scan.status,
  problem: scan.problem ?? null,
  pages: (scan.pages ?? []).map((page) => ({
    index: page.index,
    status: page.status,
    problem: page.problem ?? null,
    name: page.platformAccount
      ? (names.get(String(page.platformAccount)) ?? null)
      : null,
    sheetPage: page.sheetPage ?? null,
    review: page.review ?? 0,
    copy: page.copy ?? null,
  })),
  createdAt: scan.createdAt,
  processedAt: scan.processedAt ?? null,
});

const GEOMETRY = {
  pageWidth: PAGE.width,
  pageHeight: PAGE.height,
  markerSize: MARKER_SIZE,
  markers: MARKER_CENTERS,
  codeCells: CODE_CELLS,
  bubbleRadius: BUBBLE_RADIUS,
  bubbleRowHeight: BUBBLE_ROW_HEIGHT,
  nameBox: NAME_BOX,
  studentCode: {
    area: STUDENT_CODE_AREA,
    rows: STUDENT_CODE_ROWS,
    writeBoxes: STUDENT_CODE_WRITE_BOXES,
  },
};

@Resolver()
export class PaperExamsResolver {
  constructor(
    private readonly preparePaperSheetsService: PreparePaperSheetsService,
    private readonly createPaperScanUploadService: CreatePaperScanUploadService,
    private readonly registerPaperScansService: RegisterPaperScansService,
    private readonly findPaperProgressService: FindPaperProgressService,
    private readonly findPaperMarksQueueService: FindPaperMarksQueueService,
    private readonly resolvePaperMarkService: ResolvePaperMarkService,
    private readonly signPaperCropsService: SignPaperCropsService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly preparePaperBlankSheetsService: PreparePaperBlankSheetsService,
    private readonly manageLooseSheetsService: ManageLooseSheetsService,
    private readonly managePaperScanLinksService: ManagePaperScanLinksService,
    private readonly setPaperAiReadingService: SetPaperAiReadingService,
    private readonly findPaperOverviewService: FindPaperOverviewService,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly findPaperRosterService: FindPaperRosterService,
    private readonly ensureStudentCodesService: EnsureStudentCodesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiPaperSheetsResponse, {
    name: 'preparePaperSheets',
    description:
      'أوراق الإجابة للطباعة — بتعمل أكواد الطلاب الجداد وبترجّع القديمة زي ما هي',
  })
  async preparePaperSheets(
    @Args('input') input: ApiPreparePaperSheetsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperSheetsResponse> {
    const platformId = String(platform._id);
    const prepared = await this.preparePaperSheetsService.execute(
      platformId,
      input.exam,
      input.accounts,
    );
    const names = await this.findPlatformAccountNamesService.execute(
      platformId,
      prepared.sheets.map((sheet) => sheet.platformAccount),
    );

    const sheets = prepared.sheets
      .map((sheet) => ({
        platformAccount: sheet.platformAccount,
        copy: null,
        generic: false,
        name: names.get(sheet.platformAccount) ?? null,
        formIndex: sheet.form.index,
        pages: sheet.codes.map((code) => ({
          label: formatSheetCode(code),
          bits: encodeSheetCode(code),
        })),
      }))
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'ar'));

    return {
      success: true,
      message: sheets.length
        ? `تم تجهيز ${sheets.length} ورقة`
        : 'لا يوجد طلاب في جمهور هذا الامتحان',
      data: {
        geometry: GEOMETRY,
        forms: prepared.forms.map((form) => ({
          form: String(form._id),
          index: form.index,
          version: form.paperLayout!.version,
          pages: form.paperLayout!.pages,
        })),
        sheets,
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_SCAN)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiPaperUploadUrlResponse, {
    name: 'createPaperScanUpload',
    description: 'رابط رفع موقّع لصورة أو PDF أوراق',
  })
  async createPaperScanUpload(
    @Args('input') input: ApiCreatePaperScanUploadInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperUploadUrlResponse> {
    const slot = await this.createPaperScanUploadService.execute(
      String(platform._id),
      input.exam,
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
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_SCAN)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiPaperScansResponse, {
    name: 'registerPaperScans',
    description: 'الملفات اترفعت — ابدأ قراءتها',
  })
  async registerPaperScans(
    @Args('input') input: ApiRegisterPaperScansInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiPaperScansResponse> {
    const scans = await this.registerPaperScansService.execute(
      String(platform._id),
      input.exam,
      input.keys,
      userId,
    );
    return {
      success: true,
      message: 'تم استلام الملفات وجارٍ قراءتها',
      data: scans.map((scan) => toApiScan(scan, new Map())),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_SCAN)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'retryPaperScan',
    description: 'قراءة ملف تاني — بعد خطأ عندنا أو قراءة اتعلّقت',
  })
  async retryPaperScan(
    @Args('exam', { type: () => ID }) exam: string,
    @Args('scan', { type: () => ID }) scan: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    await this.registerPaperScansService.retry(
      String(platform._id),
      exam,
      scan,
    );
    return { success: true, message: 'تمت إعادة قراءة الملف', id: scan };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Query(() => ApiPaperProgressResponse, {
    name: 'paperProgress',
    description: 'الامتحان الورقي: الأوراق اللي وصلت والناقصة والمحتاج مصحّح',
  })
  async paperProgress(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperProgressResponse> {
    const platformId = String(platform._id);
    const progress = await this.findPaperProgressService.execute(
      platformId,
      exam,
    );

    const accounts = [
      ...progress.missing,
      ...progress.scans.flatMap((scan) =>
        (scan.pages ?? [])
          .map((page) => page.platformAccount)
          .filter(Boolean)
          .map(String),
      ),
    ];
    const names = await this.findPlatformAccountNamesService.execute(
      platformId,
      accounts,
    );

    return {
      success: true,
      message: 'تم جلب التقدّم',
      data: {
        ...progress,
        missing: progress.missing.map((account) => ({
          platformAccount: account,
          name: names.get(account) ?? null,
        })),
        scans: progress.scans.map((scan) => toApiScan(scan, names)),
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Query(() => ApiPaperMarksResponse, {
    name: 'paperMarksQueue',
    description: 'أسئلة اختياري الكود ماقدرش يحسم دوايرها',
  })
  async paperMarksQueue(
    @Args('input') input: ApiPaperMarksInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperMarksResponse> {
    const platformId = String(platform._id);
    const result = await this.findPaperMarksQueueService.execute(
      platformId,
      input.exam,
      input,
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
      message: 'تم جلب الأسئلة',
      data: result.rows.map((row) => ({
        attempt: row.attempt,
        name: names.get(row.platformAccount) ?? null,
        number: row.number,
        question: toApiQuestion(row.question),
        answer: toApiGradedAnswer(row.answer, crops),
      })),
      pagination: result.pagination,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_GRADE)
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'resolvePaperMark',
    description: 'المصحّح بيحدّد الاختيار من قصاصة الدواير',
  })
  async resolvePaperMark(
    @Args('input') input: ApiResolvePaperMarkInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiExamActionResponse> {
    await this.resolvePaperMarkService.execute(
      String(platform._id),
      input.exam,
      input.attempt,
      input.question,
      input.value ?? null,
      userId,
    );
    return { success: true, message: 'تم حفظ الإجابة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiPaperSheetsResponse, {
    name: 'preparePaperBlankSheets',
    description: 'أوراق احتياطية من غير اسم — كل نسخة جديدة بأكوادها',
  })
  async preparePaperBlankSheets(
    @Args('input') input: ApiPreparePaperBlankSheetsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperSheetsResponse> {
    const platformId = String(platform._id);
    const generic = Boolean(input.generic);
    const blank = await this.preparePaperBlankSheetsService.execute(
      platformId,
      input.exam,
      input.count,
      generic,
    );
    const forms = new Map(
      blank.map((sheet) => [String(sheet.form._id), sheet.form]),
    );

    return {
      success: true,
      message: generic
        ? `تم تجهيز ${blank.length} ورقة عامّة`
        : `تم تجهيز ${blank.length} ورقة احتياطية`,
      data: {
        geometry: GEOMETRY,
        forms: [...forms.values()].map((form) => {
          const layout = layoutOfSheet(form, generic)!;
          return {
            form: String(form._id),
            index: form.index,
            version: layout.version,
            pages: layout.pages,
          };
        }),
        sheets: blank.map((sheet) => ({
          platformAccount: null,
          copy: sheet.copy,
          generic,
          name: null,
          formIndex: sheet.form.index,
          pages: sheet.codes.map((code) => ({
            label: formatSheetCode(code),
            bits: encodeSheetCode(code),
          })),
        })),
      },
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_WRITE)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiPaperStudentCodesResponse, {
    name: 'paperStudentCodes',
    description:
      'كشف أرقام طلاب الامتحان للورقة العامّة — بيولّد رقمًا للي مالوش',
  })
  async paperStudentCodes(
    @Args('exam', { type: () => ID }) examId: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperStudentCodesResponse> {
    const platformId = String(platform._id);
    const exam = await this.findPaperExamService.execute(platformId, examId, {
      published: true,
    });
    const roster = await this.findPaperRosterService.execute(exam);
    const [codes, names] = await Promise.all([
      this.ensureStudentCodesService.execute(platformId, roster),
      this.findPlatformAccountNamesService.execute(platformId, roster),
    ]);
    const data = roster
      .filter((id) => codes.has(id))
      .map((id) => ({
        platformAccount: id,
        name: names.get(id) ?? null,
        studentCode: codes.get(id)!,
      }))
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'ar'));
    return { success: true, message: 'تم تجهيز أرقام الطلاب', data };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Query(() => ApiPaperLooseCopiesResponse, {
    name: 'paperLooseSheets',
    description: 'أوراق احتياطية اتقرت ومستنّية تتسند لطالب',
  })
  async paperLooseSheets(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperLooseCopiesResponse> {
    const platformId = String(platform._id);
    const copies = await this.manageLooseSheetsService.pending(
      platformId,
      exam,
    );
    const crops = await this.signPaperCropsService.execute(
      platformId,
      exam,
      copies.flatMap((copy) => [copy.nameCrop, copy.codeCrop]),
    );
    return {
      success: true,
      message: 'تم جلب الأوراق',
      data: copies.map(({ nameCrop, codeCrop, ...copy }) => ({
        ...copy,
        nameCropUrl: (nameCrop && crops.get(nameCrop)) || null,
        codeCropUrl: (codeCrop && crops.get(codeCrop)) || null,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_GRADE)
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'assignPaperSheet',
    description: 'إسناد ورقة احتياطية لطالب — قراءتها بتتكتب على محاولته',
  })
  async assignPaperSheet(
    @Args('input') input: ApiAssignPaperSheetInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiExamActionResponse> {
    await this.manageLooseSheetsService.assign(
      String(platform._id),
      input.exam,
      input.copy,
      input.platformAccount,
      userId,
    );
    return { success: true, message: 'تم إسناد الورقة للطالب' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_SCAN)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiPaperScanLinkResponse, {
    name: 'createPaperScanLink',
    description: 'رابط يرفع بيه الموبايل أوراق الامتحان ده من غير تسجيل دخول',
  })
  async createPaperScanLink(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiPaperScanLinkResponse> {
    return {
      success: true,
      message: 'تم إنشاء رابط التصوير',
      data: await this.managePaperScanLinksService.create(
        String(platform._id),
        exam,
        userId,
      ),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_SCAN)
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'revokePaperScanLinks',
    description: 'إيقاف كل روابط التصوير الشغّالة للامتحان',
  })
  async revokePaperScanLinks(
    @Args('exam', { type: () => ID }) exam: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    const count = await this.managePaperScanLinksService.revoke(
      String(platform._id),
      exam,
    );
    return {
      success: true,
      message: count ? 'تم إيقاف روابط التصوير' : 'لا توجد روابط تصوير نشطة',
    };
  }

  @Query(() => ApiPaperScanLinkInfoResponse, {
    name: 'paperScanLink',
    description: 'عامّ — اسم الامتحان لشاشة التصوير، أو خطأ لو الرابط مش شغّال',
  })
  async paperScanLink(
    @Args('token') token: string,
  ): Promise<ApiPaperScanLinkInfoResponse> {
    const link = await this.managePaperScanLinksService.resolve(token);
    return {
      success: true,
      message: 'رابط التصوير صالح',
      data: { examTitle: link.exam.title, expiresAt: link.expiresAt },
    };
  }

  @Mutation(() => ApiPaperUploadUrlResponse, {
    name: 'createPaperScanUploadByLink',
    description: 'عامّ — رابط رفع موقّع بالرمز',
  })
  async createPaperScanUploadByLink(
    @Args('input') input: ApiPaperScanLinkUploadInput,
  ): Promise<ApiPaperUploadUrlResponse> {
    const link = await this.managePaperScanLinksService.resolve(input.token);
    const slot = await this.createPaperScanUploadService.execute(
      link.platformId,
      String(link.exam._id),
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

  @Mutation(() => ApiPaperScansResponse, {
    name: 'registerPaperScansByLink',
    description: 'عامّ — الملفات اترفعت بالرمز، ابدأ قراءتها',
  })
  async registerPaperScansByLink(
    @Args('input') input: ApiPaperScanLinkRegisterInput,
  ): Promise<ApiPaperScansResponse> {
    const link = await this.managePaperScanLinksService.resolve(input.token);
    const scans = await this.registerPaperScansService.execute(
      link.platformId,
      String(link.exam._id),
      input.keys,
      link.createdBy,
    );
    return {
      success: true,
      message: 'تم استلام الملفات وجارٍ قراءتها',
      data: scans.map((scan) => toApiScan(scan, new Map())),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_GRADE)
  @RequireFeature('exams')
  @CourseScoped(
    'التقييد ضمني: FindPaperExamService ← FindExamService (currentStaffScope)',
  )
  @Mutation(() => ApiExamActionResponse, {
    name: 'setPaperAiReading',
    description:
      'قراءة المقالي بالنموذج وخطّ الإجابات — بعد النشر كمان، ومن حصّة التصحيح بالذكاء الاصطناعي',
  })
  async setPaperAiReading(
    @Args('input') input: ApiSetPaperAiReadingInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiExamActionResponse> {
    const exam = await this.setPaperAiReadingService.execute(
      String(platform._id),
      input.exam,
      input,
    );
    return {
      success: true,
      message: exam.paper?.aiReading
        ? 'تم تشغيل القراءة بالذكاء الاصطناعي'
        : 'تم إيقاف القراءة بالذكاء الاصطناعي',
      id: String(exam._id),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'FindPaperOverviewService بامتحانات كورساته (currentStaffScope)',
  )
  @Query(() => ApiPaperOverviewResponse, {
    name: 'paperOverview',
    description: 'كل الامتحانات الورقية بأرقامها — المراجعة والتقارير',
  })
  async paperOverview(
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperOverviewResponse> {
    const rows = await this.findPaperOverviewService.execute(
      String(platform._id),
    );
    return {
      success: true,
      message: 'تم جلب الامتحانات الورقية',
      data: rows.map(({ exam, ...row }) => ({ ...row, exam: toApiExam(exam) })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_EXAMS_READ)
  @CourseScoped(
    'FindPaperOverviewService بامتحانات كورساته (currentStaffScope)',
  )
  @Query(() => ApiPaperReviewCountResponse, {
    name: 'paperReviewCount',
    description:
      'عدّاد الشريط: اللي مستنّي مصحّح في الورقي اللي نتيجته ماتعلنتش',
  })
  async paperReviewCount(
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiPaperReviewCountResponse> {
    return {
      success: true,
      message: 'تم جلب العدد',
      count: await this.findPaperOverviewService.pending(String(platform._id)),
    };
  }
}
