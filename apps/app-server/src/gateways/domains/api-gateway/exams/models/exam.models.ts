import {
  Field,
  Float,
  ID,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../shared/models/pagination.model';
import {
  AssessmentType,
  AttemptStatus,
  ExamAudience,
  ExamDelivery,
  ExamFollowUpReason,
  ExamGradingMode,
  ExamKind,
  ExamResultPolicy,
  ExamReveal,
  ExamStatus,
  GradeSource,
  PaperAnswerScript,
  PaperMarkStatus,
  QuestionDifficulty,
  QuestionType,
  RubricState,
  VoidPolicy,
} from '@academyos/enums';

registerEnumType(QuestionType, { name: 'ApiQuestionType' });
registerEnumType(QuestionDifficulty, { name: 'ApiQuestionDifficulty' });
registerEnumType(ExamStatus, { name: 'ApiExamStatus' });
registerEnumType(ExamGradingMode, { name: 'ApiExamGradingMode' });
registerEnumType(ExamResultPolicy, { name: 'ApiExamResultPolicy' });
registerEnumType(ExamReveal, { name: 'ApiExamReveal' });
registerEnumType(ExamAudience, { name: 'ApiExamAudience' });
registerEnumType(AttemptStatus, { name: 'ApiAttemptStatus' });
registerEnumType(GradeSource, { name: 'ApiGradeSource' });
registerEnumType(RubricState, { name: 'ApiRubricState' });
registerEnumType(VoidPolicy, { name: 'ApiVoidPolicy' });
registerEnumType(ExamDelivery, { name: 'ApiExamDelivery' });
registerEnumType(ExamKind, { name: 'ApiExamKind' });
registerEnumType(AssessmentType, {
  name: 'ApiAssessmentType',
  description: 'نوع التقييم في «مركز التقييم» — للعرض والفلترة',
});
registerEnumType(PaperMarkStatus, { name: 'ApiPaperMarkStatus' });
registerEnumType(ExamFollowUpReason, { name: 'ApiExamFollowUpReason' });
registerEnumType(PaperAnswerScript, { name: 'ApiPaperAnswerScript' });

@ObjectType()
export class ApiExamActionResponse extends BaseResponse {
  @Field(() => ID, { nullable: true }) id?: string | null;
}

@ObjectType()
export class ApiBankSlotCount {
  @Field(() => QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty) difficulty: QuestionDifficulty;
  @Field(() => Int) count: number;
}

@ObjectType()
export class ApiQuestionBank {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => Int) questions: number;
  @Field(() => [ApiBankSlotCount], {
    description: 'عدد الأسئلة في كل خانة (نوع × مستوى)',
  })
  slots: ApiBankSlotCount[];
  @Field(() => Boolean, {
    description: 'متاح للتدريب اليومي — أسئلته بتتعرض للطلاب بإجاباتها',
  })
  practiceEnabled: boolean;
  @Field(() => ID, {
    nullable: true,
    description: 'الكورس اللي طلابه بيتدرّبوا عليه',
  })
  practiceCourse: string | null;
  @Field(() => ID, {
    nullable: true,
    description: 'كورس البنك — `null` = بنك المنصّة',
  })
  course: string | null;
  @Field(() => ID, { nullable: true, description: 'تصنيف البنك' }) folder:
    string | null;
  @Field(() => [ID], { description: 'دروس البنك — فاضي = بنك عامّ للكورس' })
  lessons: string[];
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType()
export class ApiQuestionBankFolder {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => ID, {
    nullable: true,
    description: 'كورس التصنيف — `null` = عامّ',
  })
  course: string | null;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => Int) banks: number;
  @Field(() => Int) questions: number;
  @Field(() => Int, { description: 'دروس الكورس اللي ليها بنك' })
  lessonsCovered: number;
  @Field(() => Int, { description: 'كل دروس الكورس' }) lessonsTotal: number;
  @Field(() => Int, { description: 'بنوك متاحة للتدريب' }) practice: number;
  @Field(() => Date, { nullable: true }) updatedAt: Date | null;
}

@ObjectType()
export class ApiQuestionBankFoldersResponse extends BaseResponse {
  @Field(() => [ApiQuestionBankFolder]) data: ApiQuestionBankFolder[];
}

@ObjectType()
export class ApiCurriculumSection {
  @Field(() => ID) _id: string;
  @Field(() => ID, { nullable: true }) parent: string | null;
  @Field(() => String) title: string;
  @Field(() => Int) position: number;
}

@ObjectType()
export class ApiCurriculumLesson {
  @Field(() => ID) _id: string;
  @Field(() => ID, { nullable: true }) section: string | null;
  @Field(() => String) title: string;
  @Field(() => Int) position: number;
}

@ObjectType()
export class ApiAssessmentCurriculumResponse extends BaseResponse {
  @Field(() => [ApiCurriculumSection]) sections: ApiCurriculumSection[];
  @Field(() => [ApiCurriculumLesson]) lessons: ApiCurriculumLesson[];
}

@ObjectType()
export class ApiLessonBanksResponse extends BaseResponse {
  @Field(() => Int, { description: 'البنوك اللي اتعملت' }) created: number;
}

@ObjectType()
export class ApiQuestionBanksResponse extends BaseResponse {
  @Field(() => [ApiQuestionBank]) data: ApiQuestionBank[];
}

@ObjectType()
export class ApiQuestionOption {
  @Field(() => ID) _id: string;
  @Field(() => String) text: string;
}

@ObjectType()
export class ApiRubricPoint {
  @Field(() => ID) _id: string;
  @Field(() => String) text: string;
  @Field(() => Float) score: number;
}

@ObjectType()
export class ApiQuestion {
  @Field(() => ID) _id: string;
  @Field(() => ID, {
    nullable: true,
    description: 'سؤال البنك — موجود في أسئلة النماذج بس',
  })
  source?: string | null;
  @Field(() => QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty) difficulty: QuestionDifficulty;
  @Field(() => Float) score: number;
  @Field(() => String) text: string;
  @Field(() => [ApiQuestionOption]) options: ApiQuestionOption[];
  // Answer fields stay null until the student is allowed to see the results.
  @Field(() => ID, { nullable: true }) correctOption: string | null;
  @Field(() => Boolean, { nullable: true }) correctBoolean: boolean | null;
  @Field(() => String, { nullable: true }) modelAnswer: string | null;
  @Field(() => [ApiRubricPoint]) rubric: ApiRubricPoint[];
  @Field(() => String, { nullable: true }) explanation: string | null;
  @Field(() => [String]) tags: string[];
}

@ObjectType()
export class ApiQuestionsResponse extends BaseResponse {
  @Field(() => [ApiQuestion]) data: ApiQuestion[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType()
export class ApiImportRowIssue {
  @Field(() => Int, { description: 'رقم الصف في الشيت' }) row: number;
  @Field(() => [String]) errors: string[];
}

@ObjectType()
export class ApiQuestionImportReport {
  @Field(() => Int) total: number;
  @Field(() => Int, { description: 'هيتضاف (أو اتضاف)' }) valid: number;
  @Field(() => [Int], { description: 'صفوف نصّها مطابق لسؤال موجود' })
  duplicates: number[];
  @Field(() => [ApiImportRowIssue]) issues: ApiImportRowIssue[];
  @Field(() => Int) imported: number;
}

@ObjectType()
export class ApiQuestionImportResponse extends BaseResponse {
  @Field(() => ApiQuestionImportReport) data: ApiQuestionImportReport;
}

@ObjectType()
export class ApiQuestionImportUpload {
  @Field(() => String, {
    description: 'ارفع الملف عليه بـ PUT وبنفس Content-Type',
  })
  uploadUrl: string;
  @Field(() => String, { description: 'بيتبعت لـ importQuestionsFile' })
  key: string;
  @Field(() => Int) expiresInSec: number;
}

@ObjectType()
export class ApiQuestionImportUploadResponse extends BaseResponse {
  @Field(() => ApiQuestionImportUpload) data: ApiQuestionImportUpload;
}

@ObjectType()
export class ApiQuestionImportTemplate {
  @Field(() => String) filename: string;
  @Field(() => String) mimetype: string;
  @Field(() => String, { description: 'محتوى الملف base64' }) content: string;
}

@ObjectType()
export class ApiQuestionImportTemplateResponse extends BaseResponse {
  @Field(() => ApiQuestionImportTemplate) data: ApiQuestionImportTemplate;
}

@ObjectType()
export class ApiBlueprintSlot {
  @Field(() => QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty, {
    nullable: true,
    description: '`null` = أي مستوى',
  })
  difficulty: QuestionDifficulty | null;
  @Field(() => ID, {
    nullable: true,
    description: 'من البنك ده بس — `null` = من كل بنوك الامتحان',
  })
  bank: string | null;
  @Field(() => Int) count: number;
}

@ObjectType()
export class ApiExamBlueprint {
  @Field(() => ID, {
    nullable: true,
    description: '⚠️ قديم — أول بنك. استعمل `banks`',
  })
  bank: string | null;
  @Field(() => [ID], { description: 'بنوك الامتحان' }) banks: string[];
  @Field(() => Int) forms: number;
  @Field(() => [ApiBlueprintSlot]) slots: ApiBlueprintSlot[];
  @Field(() => [String]) tags: string[];
}

@ObjectType()
export class ApiExamCounts {
  @Field(() => Int) forms: number;
  @Field(() => Int, { description: 'أسئلة النموذج الواحد' }) questions: number;
  @Field(() => Float) totalScore: number;
  @Field(() => Int) started: number;
  @Field(() => Int) submitted: number;
  @Field(() => Int) graded: number;
  @Field(() => Int, { description: 'إجابات مستنّية المدرّس' }) toReview: number;
}

@ObjectType()
export class ApiVoidedQuestion {
  @Field(() => ID) question: string;
  @Field(() => VoidPolicy) policy: VoidPolicy;
}

@ObjectType()
export class ApiExamAiUsage {
  @Field(() => Int) calls: number;
  @Field(() => Int) answers: number;
  @Field(() => Int) skipped: number;
  @Field(() => Int, { description: 'تقدير من عدد الحروف — مش عدّ المزوّد' })
  estimatedTokens: number;
  @Field(() => Date, { nullable: true }) lastRunAt: Date | null;
}

@ObjectType('ApiResultsWithdrawal')
export class ApiResultsWithdrawal {
  @Field(() => Date) at: Date;
  @Field(() => String) reason: string;
}

@ObjectType('ApiCommonMistake')
export class ApiCommonMistake {
  @Field(() => String, {
    nullable: true,
    description: 'نصّ الاختيار الغلط (اختياري)',
  })
  text: string | null;
  @Field(() => Boolean, {
    nullable: true,
    description: 'صح/خطأ — الإجابة الغلط اللي اتختارت',
  })
  boolean: boolean | null;
  @Field(() => Int) count: number;
}

@ObjectType()
export class ApiExam {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true }) instructions: string | null;
  @Field(() => ExamStatus) status: ExamStatus;
  @Field(() => ExamDelivery) delivery: ExamDelivery;
  @Field(() => ExamKind, { description: 'امتحان ولا واجب' }) kind: ExamKind;
  @Field(() => ID, { nullable: true, description: 'الواجب: الدرس' }) lesson:
    string | null;
  @Field(() => [ID], { description: 'دروس الامتحان (غير الواجب)' })
  lessons: string[];
  @Field(() => AssessmentType, {
    nullable: true,
    description: 'نوعه في «مركز التقييم» — الغايب = امتحان قديم',
  })
  assessment: AssessmentType | null;
  @Field(() => Int, {
    nullable: true,
    description: 'الورقي: سطور مربّع المقالي',
  })
  paperEssayLines: number | null;
  @Field(() => PaperAnswerScript, {
    description: 'الورقي: خطّ الإجابات — بيقرّر الاعتماد التلقائي',
  })
  paperAnswerScript: PaperAnswerScript;
  @Field(() => Boolean, { description: 'الورقي: قراءة المقالي بالنموذج' })
  paperAiReading: boolean;
  @Field(() => ExamAudience) audience: ExamAudience;
  @Field(() => ID, { nullable: true }) course: string | null;
  @Field(() => ID, { nullable: true }) group: string | null;
  @Field(() => ApiExamBlueprint) blueprint: ApiExamBlueprint;
  @Field(() => Date, { nullable: true }) opensAt: Date | null;
  @Field(() => Date, { nullable: true }) closesAt: Date | null;
  @Field(() => Int, { nullable: true }) durationMin: number | null;
  @Field(() => Boolean) shuffleQuestions: boolean;
  @Field(() => Boolean) shuffleOptions: boolean;
  @Field(() => ExamGradingMode) gradingMode: ExamGradingMode;
  @Field(() => ExamResultPolicy) resultPolicy: ExamResultPolicy;
  @Field(() => ExamReveal) reveal: ExamReveal;
  @Field(() => Date, { nullable: true }) resultsReleasedAt: Date | null;
  @Field(() => Date, {
    nullable: true,
    description: 'ميعاد الإعلان مع SCHEDULED',
  })
  releaseAt: Date | null;
  @Field(() => Boolean, {
    description:
      'النتايج مفتوحة للطلاب دلوقتي (resultsOpen) — فوري أو اتعلنت أو ميعادها جه',
  })
  resultsOpen: boolean;
  @Field(() => [ApiResultsWithdrawal], {
    description: 'سحب الإعلان — إمتى وليه',
  })
  resultsWithdrawals: ApiResultsWithdrawal[];
  @Field(() => [ApiVoidedQuestion]) voided: ApiVoidedQuestion[];
  @Field(() => ApiExamAiUsage) aiUsage: ApiExamAiUsage;
  @Field(() => ApiExamCounts) counts: ApiExamCounts;
  @Field(() => Date, { nullable: true }) createdAt?: Date;
}

@ObjectType()
export class ApiExamsResponse extends BaseResponse {
  @Field(() => [ApiExam]) data: ApiExam[];
}

@ObjectType()
export class ApiExamForm {
  @Field(() => ID) _id: string;
  @Field(() => Int) index: number;
  @Field(() => Float) totalScore: number;
  @Field(() => [ApiQuestion]) questions: ApiQuestion[];
}

@ObjectType()
export class ApiExamDetail {
  @Field(() => ApiExam) exam: ApiExam;
  @Field(() => [ApiExamForm]) forms: ApiExamForm[];
}

@ObjectType()
export class ApiExamResponse extends BaseResponse {
  @Field(() => ApiExamDetail, { nullable: true }) data?: ApiExamDetail;
}

@ObjectType()
export class ApiSlotShortage {
  @Field(() => QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty, { nullable: true })
  difficulty: QuestionDifficulty | null;
  @Field(() => ID, { nullable: true }) bank: string | null;
  @Field(() => Int, { description: 'المطلوب في النموذج' }) count: number;
  @Field(() => Int, { description: 'الموجود في البنك' }) available: number;
}

@ObjectType()
export class ApiGenerateFormsResponse extends BaseResponse {
  @Field(() => Int) forms: number;
  @Field(() => [ApiSlotShortage], { description: 'مش فاضية = مفيش توليد حصل' })
  shortages: ApiSlotShortage[];
  @Field(() => Float, { description: 'نسبة الأسئلة المكرّرة بين النماذج ٠–١' })
  overlap: number;
}

@ObjectType()
export class ApiRubricMark {
  @Field(() => ID) point: string;
  @Field(() => RubricState) state: RubricState;
}

@ObjectType()
export class ApiAttemptRow {
  @Field(() => ID) _id: string;
  @Field(() => ID) platformAccount: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Int) formIndex: number;
  @Field(() => AttemptStatus) status: AttemptStatus;
  @Field(() => Float) score: number;
  @Field(() => Float) maxScore: number;
  @Field(() => Date) startedAt: Date;
  @Field(() => Date, { nullable: true }) submittedAt: Date | null;
  @Field(() => Int) blurCount: number;
  @Field(() => Int) toReview: number;
  @Field(() => [ApiGradeCorrection], {
    description: 'تعديلات الدرجة بعد ما الطالب شاف نتيجته',
  })
  corrections: ApiGradeCorrection[];
}

@ObjectType('ApiGradeCorrection')
export class ApiGradeCorrection {
  @Field(() => Date) at: Date;
  @Field(() => Float) from: number;
  @Field(() => Float) to: number;
  @Field(() => String) reason: string;
}

@ObjectType()
export class ApiExamAttemptsResponse extends BaseResponse {
  @Field(() => [ApiAttemptRow]) data: ApiAttemptRow[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType()
export class ApiGradedAnswer {
  @Field(() => ID, { description: 'السؤال جوّه نموذج الطالب' })
  question: string;
  @Field(() => ID, { nullable: true }) option: string | null;
  @Field(() => Boolean, { nullable: true }) boolean: boolean | null;
  @Field(() => String, { nullable: true }) text: string | null;
  @Field(() => Float, { nullable: true, description: 'null = لسه ماتصحّحتش' })
  score: number | null;
  @Field(() => Float, { nullable: true }) aiScore: number | null;
  @Field(() => GradeSource, { nullable: true }) source: GradeSource | null;
  @Field(() => Boolean) needsReview: boolean;
  @Field(() => String, { nullable: true }) reason: string | null;
  @Field(() => Float, { nullable: true }) confidence: number | null;
  @Field(() => [ApiRubricMark]) rubric: ApiRubricMark[];
  @Field(() => PaperMarkStatus, {
    nullable: true,
    description: 'الورقي: الدواير اتقرت إزاي',
  })
  mark: PaperMarkStatus | null;
  @Field(() => String, {
    nullable: true,
    description: 'الورقي: رابط موقّع قصير لقصاصة الإجابة من الورقة',
  })
  cropUrl: string | null;
}

@ObjectType()
export class ApiAttemptPaper {
  @Field(() => ApiAttemptRow) attempt: ApiAttemptRow;
  @Field(() => [ApiQuestion], { description: 'بترتيب النموذج' })
  questions: ApiQuestion[];
  @Field(() => [ApiGradedAnswer]) answers: ApiGradedAnswer[];
}

@ObjectType()
export class ApiAttemptPaperResponse extends BaseResponse {
  @Field(() => ApiAttemptPaper, { nullable: true }) data?: ApiAttemptPaper;
}

@ObjectType()
export class ApiQuestionStat {
  @Field(() => ID) source: string;
  @Field(() => String) text: string;
  @Field(() => QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty) difficulty: QuestionDifficulty;
  @Field(() => Float) score: number;
  @Field(() => Int) graded: number;
  @Field(() => Float, {
    nullable: true,
    description: 'متوسّط الدرجة ÷ درجة السؤال',
  })
  successRate: number | null;
  @Field(() => VoidPolicy, { nullable: true }) voided: VoidPolicy | null;
  @Field(() => Int, { description: 'خدوا أقلّ من الدرجة الكاملة' })
  wrong: number;
  @Field(() => ApiCommonMistake, {
    nullable: true,
    description: 'أكتر إجابة غلط اتختارت وعددها',
  })
  commonMistake: ApiCommonMistake | null;
}

@ObjectType()
export class ApiFormStat {
  @Field(() => Int) index: number;
  @Field(() => Int) attempts: number;
  @Field(() => Float, { nullable: true }) average: number | null;
  @Field(() => Boolean, { description: 'عيّنة صغيرة — الفرق ممكن يبقى صدفة' })
  smallSample: boolean;
}

@ObjectType()
export class ApiExamTagStat {
  @Field(() => String) tag: string;
  @Field(() => Int) questions: number;
  @Field(() => Int) graded: number;
  @Field(() => Float, { nullable: true }) successRate: number | null;
}

@ObjectType()
export class ApiExamFollowUp {
  @Field(() => ID) platformAccount: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Float) ratio: number;
  @Field(() => Float, {
    nullable: true,
    description: 'نسبته في آخر امتحان مصحّح قبله',
  })
  previous: number | null;
  @Field(() => [ExamFollowUpReason]) reasons: ExamFollowUpReason[];
}

@ObjectType()
export class ApiExamStats {
  @Field(() => Int) graded: number;
  @Field(() => Int, {
    description:
      'سلّموا ولسه فيه مقالي من غير درجة — نتيجتهم مابتطلعش حتى بعد الإعلان',
  })
  pending: number;
  @Field(() => Float, { nullable: true }) average: number | null;
  @Field(() => Float, { nullable: true }) highest: number | null;
  @Field(() => Float, { nullable: true }) lowest: number | null;
  @Field(() => [Int], { description: 'خمس شرايح: ٠–٢٠٪ … ٨٠–١٠٠٪' })
  distribution: number[];
  @Field(() => [ApiFormStat]) forms: ApiFormStat[];
  @Field(() => [ApiQuestionStat]) questions: ApiQuestionStat[];
  @Field(() => [ApiExamTagStat], {
    description: 'الأبواب من وسوم الأسئلة — الأضعف أولًا',
  })
  tags: ApiExamTagStat[];
  @Field(() => [ApiExamFollowUp], {
    description: 'تحت الحدّ أو نزل عن امتحانه اللي قبله — الأسوأ أولًا',
  })
  followUp: ApiExamFollowUp[];
}

@ObjectType()
export class ApiExamStatsResponse extends BaseResponse {
  @Field(() => ApiExamStats) data: ApiExamStats;
}

@ObjectType()
export class ApiEssayQueueRow {
  @Field(() => ID) source: string;
  @Field(() => ApiQuestion) question: ApiQuestion;
  @Field(() => Int) answers: number;
  @Field(() => Int) ungraded: number;
  @Field(() => Int) review: number;
}

@ObjectType()
export class ApiGradingQueueResponse extends BaseResponse {
  @Field(() => [ApiEssayQueueRow]) data: ApiEssayQueueRow[];
}

@ObjectType()
export class ApiGradingAnswerRow {
  @Field(() => ID) attempt: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => ApiGradedAnswer) answer: ApiGradedAnswer;
}

@ObjectType()
export class ApiGradingAnswersResponse extends BaseResponse {
  @Field(() => ApiQuestion, { nullable: true }) question?: ApiQuestion;
  @Field(() => [ApiGradingAnswerRow]) data: ApiGradingAnswerRow[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType()
export class ApiAiGradingPlan {
  @Field(() => Int, { description: 'إجابات مقالي من غير درجة' })
  pending: number;
  @Field(() => Int, { description: 'اللي هيتبعت للنموذج بعد جمع المتطابق' })
  unique: number;
  @Field(() => Int) calls: number;
  @Field(() => Int, { description: 'الباقي من سقف الشهر' }) remaining: number;
  @Field(() => Int, { description: 'فوق السقف — للتصحيح اليدوي' })
  overCap: number;
}

@ObjectType()
export class ApiAiGradingPlanResponse extends BaseResponse {
  @Field(() => ApiAiGradingPlan) data: ApiAiGradingPlan;
}

@ObjectType()
export class ApiStoreExamAttempt {
  @Field(() => AttemptStatus) status: AttemptStatus;
  @Field(() => Date) startedAt: Date;
  @Field(() => Date) dueAt: Date;
  @Field(() => Date, { nullable: true }) submittedAt: Date | null;
}

@ObjectType()
export class ApiStoreExamResult {
  @Field(() => Float) score: number;
  @Field(() => Float) maxScore: number;
}

@ObjectType()
export class ApiStoreExamQuestion {
  @Field(() => ID) _id: string;
  @Field(() => QuestionType) type: QuestionType;
  @Field(() => String) text: string;
  @Field(() => Float) score: number;
  @Field(() => [ApiQuestionOption]) options: ApiQuestionOption[];

  @Field(() => ID, { nullable: true }) answerOption: string | null;
  @Field(() => Boolean, { nullable: true }) answerBoolean: boolean | null;
  @Field(() => String, { nullable: true }) answerText: string | null;
  @Field(() => String, {
    nullable: true,
    description: 'الورقي: إجابته بخطّه من الورقة — رابط موقّع قصير',
  })
  answerCropUrl: string | null;

  @Field(() => Float, { nullable: true }) earned: number | null;
  @Field(() => Boolean) voided: boolean;
  @Field(() => ID, { nullable: true }) correctOption: string | null;
  @Field(() => Boolean, { nullable: true }) correctBoolean: boolean | null;
  @Field(() => String, { nullable: true }) modelAnswer: string | null;
  @Field(() => String, { nullable: true }) explanation: string | null;
  @Field(() => String, { nullable: true }) reason: string | null;
}

@ObjectType()
export class ApiStoreExam {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true }) instructions: string | null;
  @Field(() => Date, { nullable: true }) opensAt: Date | null;
  @Field(() => Date, { nullable: true }) closesAt: Date | null;
  @Field(() => Int, { nullable: true }) durationMin: number | null;
  @Field(() => Boolean, {
    description:
      'ورقي — مابيتحلّش على الموقع، ونتيجته بتظهر بعد ما ورقته تتقري',
  })
  paper: boolean;
  @Field(() => ExamKind, { description: 'امتحان ولا واجب' }) kind: ExamKind;
  @Field(() => ID, {
    nullable: true,
    description: 'الواجب: الدرس — بطاقة الواجب تحت الفيديو',
  })
  lesson: string | null;
  @Field(() => Boolean, { description: 'الامتحان اتقفل (يدوي أو وقته خلص)' })
  closed: boolean;
  @Field(() => Date, {
    description: 'ساعة السيرفر — العدّاد بيتحسب عليها مش على ساعة الجهاز',
  })
  now: Date;
  @Field(() => ApiStoreExamAttempt, { nullable: true })
  attempt: ApiStoreExamAttempt | null;
  @Field(() => ApiStoreExamResult, {
    nullable: true,
    description: 'null = النتيجة لسه ماتعلنتش',
  })
  result: ApiStoreExamResult | null;
  @Field(() => Boolean) answersRevealed: boolean;

  @Field(() => [ApiStoreExamQuestion], {
    description: 'فاضية قبل البدء، وبعد التسليم لو الإجابات مش متاحة',
  })
  questions: ApiStoreExamQuestion[];
}

@ObjectType()
export class ApiStoreExamResponse extends BaseResponse {
  @Field(() => ApiStoreExam, { nullable: true }) data?: ApiStoreExam;
}

@ObjectType()
export class ApiMyExamsResponse extends BaseResponse {
  @Field(() => [ApiStoreExam]) data: ApiStoreExam[];
}
