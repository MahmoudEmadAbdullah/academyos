import { Field, Float, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsIn,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PAPER_BLANK_SHEETS_MAX, PAPER_ESSAY_LINES_MAX, PAPER_SCAN_REGISTER_MAX, ESSAY_ANSWER_MAX } from 'src/shared/constants';
import { PAPER_SCAN_MIMES, PAPER_SCAN_PDF_MAX_BYTES } from '@academyos/constants';
import {
  AssessmentType,
  AttemptStatus,
  ExamAudience,
  ExamDelivery,
  ExamGradingMode,
  ExamKind,
  ExamResultPolicy,
  ExamReveal,
  PaperAnswerScript,
  QuestionDifficulty,
  QuestionType,
  RubricState,
  VoidPolicy,
} from '@academyos/enums';

@InputType()
// Every field needs a class-validator decorator: the whitelist pipe silently drops the rest.
export class ApiSaveQuestionBankInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() bank?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;
  @Field(() => Boolean, {
    nullable: true,
    description: 'إتاحة البنك للتدريب اليومي',
  })
  @IsOptional()
  @IsBoolean()
  practiceEnabled?: boolean;
  @Field(() => ID, {
    nullable: true,
    description: 'الكورس اللي طلابه بيتدرّبوا — مطلوب مع التفعيل',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  practiceCourse?: string | null;
  @Field(() => ID, {
    nullable: true,
    description:
      'كورس البنك — مطلوب لمدرّس السنتر المقيّد بكورساته، و`null` = بنك المنصّة',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  course?: string | null;
  @Field(() => ID, {
    nullable: true,
    description: 'التصنيف — كورس البنك بييجي منه',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  folder?: string | null;
  @Field(() => [ID], { nullable: true, description: 'دروس البنك من كورسه' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(60)
  @IsString({ each: true })
  lessons?: string[] | null;
}

@InputType()
export class ApiSaveQuestionBankFolderInput {
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsMongoId()
  folder?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;
  @Field(() => ID, {
    nullable: true,
    description: 'عند الإنشاء بس — `null` = تصنيف عامّ',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  course?: string | null;
}

@InputType()
export class ApiCreateLessonBanksInput {
  @Field(() => ID) @IsMongoId() folder: string;
  @Field(() => [ID], {
    description: 'الدروس اللي هيتعمل لكل واحد منها بنك باسمه',
  })
  @IsArray()
  @ArrayMaxSize(60)
  @IsMongoId({ each: true })
  lessons: string[];
}

@InputType()
export class ApiRubricPointInput {
  @Field(() => String) @IsString() @MaxLength(500) text: string;
  @Field(() => Float) @IsNumber() score: number;
}

@InputType()
export class ApiSaveQuestionInput {
  @Field(() => ID) @IsMongoId() bank: string;
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsMongoId()
  question?: string;

  @Field(() => QuestionType) @IsEnum(QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty)
  @IsEnum(QuestionDifficulty)
  difficulty: QuestionDifficulty;
  @Field(() => Float) @IsNumber() score: number;
  @Field(() => String) @IsString() @MaxLength(4000) text: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  options?: string[];

  @Field(() => Int, {
    nullable: true,
    description: 'ترتيب الاختيار الصح في options (من صفر)',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  correctIndex?: number;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  correctBoolean?: boolean;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  modelAnswer?: string;

  @Field(() => [ApiRubricPointInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ApiRubricPointInput)
  rubric?: ApiRubricPointInput[];

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  explanation?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  tags?: string[];
}

@InputType()
export class ApiFindQuestionsInput {
  @Field(() => ID) @IsMongoId() bank: string;
  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;
  @Field(() => Int, { nullable: true, defaultValue: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
  @Field(() => QuestionType, { nullable: true })
  @IsOptional()
  @IsEnum(QuestionType)
  type?: QuestionType;
  @Field(() => QuestionDifficulty, { nullable: true })
  @IsOptional()
  @IsEnum(QuestionDifficulty)
  difficulty?: QuestionDifficulty;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  tag?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;
}

@InputType()
export class ApiQuestionImportRowInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  type?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  difficulty?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  score?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  text?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  options?: string[];

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  answer?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  rubric?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  tags?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  explanation?: string;
}

@InputType()
export class ApiImportQuestionsInput {
  @Field(() => ID) @IsMongoId() bank: string;

  @Field(() => [ApiQuestionImportRowInput])
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ApiQuestionImportRowInput)
  rows: ApiQuestionImportRowInput[];

  @Field(() => Boolean, {
    defaultValue: false,
    description: 'false = معاينة من غير كتابة',
  })
  @IsBoolean()
  apply: boolean;

  @Field(() => Boolean, { defaultValue: true })
  @IsBoolean()
  skipDuplicates: boolean;
}

@InputType()
export class ApiCreateQuestionImportUploadInput {
  @Field(() => ID) @IsMongoId() bank: string;

  @Field(() => String, { description: 'نوع ملف xlsx' })
  @IsString()
  @MaxLength(120)
  mimetype: string;

  @Field(() => Int) @IsInt() @Min(1) sizeInBytes: number;
}

@InputType()
export class ApiImportQuestionsFileInput {
  @Field(() => ID) @IsMongoId() bank: string;

  @Field(() => String, {
    description: 'المفتاح اللي رجع من createQuestionImportUpload',
  })
  @IsString()
  @MaxLength(300)
  key: string;

  @Field(() => Boolean, {
    defaultValue: false,
    description: 'false = معاينة من غير كتابة',
  })
  @IsBoolean()
  apply: boolean;

  @Field(() => Boolean, { defaultValue: true })
  @IsBoolean()
  skipDuplicates: boolean;
}

@InputType()
export class ApiBlueprintSlotInput {
  @Field(() => QuestionType) @IsEnum(QuestionType) type: QuestionType;
  @Field(() => QuestionDifficulty, {
    nullable: true,
    description: '`null` = أي مستوى',
  })
  @IsOptional()
  @IsEnum(QuestionDifficulty)
  difficulty?: QuestionDifficulty | null;
  @Field(() => ID, {
    nullable: true,
    description: 'من البنك ده بس — من بنوك الامتحان',
  })
  @IsOptional()
  @IsMongoId()
  bank?: string | null;
  @Field(() => Int) @IsInt() @Min(0) @Max(200) count: number;
}

@InputType()
export class ApiExamBlueprintInput {
  @Field(() => ID, {
    nullable: true,
    description: '⚠️ قديم — بنك واحد. استعمل `banks`',
  })
  @IsOptional()
  @IsMongoId()
  bank?: string | null;
  @Field(() => [ID], {
    nullable: true,
    description: 'بنوك الامتحان (نفس كورسه)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsMongoId({ each: true })
  banks?: string[] | null;
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  forms?: number;

  @Field(() => [ApiBlueprintSlotInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ApiBlueprintSlotInput)
  slots?: ApiBlueprintSlotInput[];

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  tags?: string[];
}

@InputType()
export class ApiSaveExamInput {
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() exam?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  instructions?: string | null;
  @Field(() => ExamAudience, { nullable: true })
  @IsOptional()
  @IsEnum(ExamAudience)
  audience?: ExamAudience;
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  course?: string | null;
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  group?: string | null;

  @Field(() => ApiExamBlueprintInput, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => ApiExamBlueprintInput)
  blueprint?: ApiExamBlueprintInput;

  @Field(() => Date, { nullable: true })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  opensAt?: Date | null;
  @Field(() => Date, { nullable: true })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  closesAt?: Date | null;
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  durationMin?: number | null;
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  shuffleQuestions?: boolean;
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  shuffleOptions?: boolean;
  @Field(() => ExamGradingMode, { nullable: true })
  @IsOptional()
  @IsEnum(ExamGradingMode)
  gradingMode?: ExamGradingMode;
  @Field(() => ExamResultPolicy, { nullable: true })
  @IsOptional()
  @IsEnum(ExamResultPolicy)
  resultPolicy?: ExamResultPolicy;
  @Field(() => Date, {
    nullable: true,
    description: 'ميعاد الإعلان مع SCHEDULED',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  releaseAt?: Date | null;
  @Field(() => ExamReveal, { nullable: true })
  @IsOptional()
  @IsEnum(ExamReveal)
  reveal?: ExamReveal;

  @Field(() => ExamDelivery, {
    nullable: true,
    description: 'عند الإنشاء بس — الغايب = على الموقع',
  })
  @IsOptional()
  @IsEnum(ExamDelivery)
  delivery?: ExamDelivery;

  @Field(() => ExamKind, {
    nullable: true,
    description: 'عند الإنشاء بس — امتحان أو واجب (الغايب = امتحان)',
  })
  @IsOptional()
  @IsEnum(ExamKind)
  kind?: ExamKind;

  @Field(() => ID, {
    nullable: true,
    description: 'الواجب: الدرس (من نفس الكورس)',
  })
  @IsOptional()
  @IsString()
  lesson?: string | null;

  @Field(() => [ID], {
    nullable: true,
    description: 'دروس الامتحان (غير الواجب) — من نفس الكورس',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(60)
  @IsString({ each: true })
  lessons?: string[] | null;

  @Field(() => AssessmentType, {
    nullable: true,
    description: 'نوعه في «مركز التقييم»',
  })
  @IsOptional()
  @IsEnum(AssessmentType)
  assessment?: AssessmentType | null;

  @Field(() => Int, {
    nullable: true,
    description: 'الورقي: سطور مربّع كل سؤال مقالي',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(PAPER_ESSAY_LINES_MAX)
  paperEssayLines?: number | null;

  @Field(() => PaperAnswerScript, { nullable: true })
  @IsOptional()
  @IsEnum(PaperAnswerScript)
  paperAnswerScript?: PaperAnswerScript;
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  paperAiReading?: boolean;
}

@InputType()
export class ApiSetExamFormInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => Int, { nullable: true, description: 'غايب = نموذج جديد' })
  @IsOptional()
  @IsInt()
  @Min(0)
  index?: number;

  @Field(() => [ID])
  @IsArray()
  @ArrayMaxSize(200)
  @IsMongoId({ each: true })
  questions: string[];
}

@InputType()
export class ApiFindExamAttemptsInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;
  @Field(() => Int, { nullable: true, defaultValue: 30 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
  @Field(() => AttemptStatus, { nullable: true })
  @IsOptional()
  @IsEnum(AttemptStatus)
  status?: AttemptStatus;
}

@InputType()
export class ApiGradingAnswersInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => ID, { description: 'سؤال البنك (source)' })
  @IsMongoId()
  source: string;
  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;
  @Field(() => Int, { nullable: true, defaultValue: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
  @Field(() => Boolean, {
    nullable: true,
    defaultValue: false,
    description: 'true = كل الإجابات، مش المحتاج شغل بس',
  })
  @IsOptional()
  @IsBoolean()
  all?: boolean;
}

@InputType()
export class ApiRubricMarkInput {
  @Field(() => ID) @IsMongoId() point: string;
  @Field(() => RubricState) @IsEnum(RubricState) state: RubricState;
}

@InputType()
export class ApiGradeAnswerInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => ID) @IsMongoId() attempt: string;
  @Field(() => ID, { description: 'السؤال جوّه نموذج الطالب' })
  @IsMongoId()
  question: string;

  @Field(() => [ApiRubricMarkInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ApiRubricMarkInput)
  marks?: ApiRubricMarkInput[];

  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  score?: number;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  comment?: string | null;
  @Field(() => String, {
    nullable: true,
    description: 'سبب التعديل — إجباري لو الطالب شاف نتيجته',
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string | null;
}

@InputType()
export class ApiVoidQuestionInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => ID) @IsMongoId() source: string;
  @Field(() => VoidPolicy, {
    nullable: true,
    description: 'غايب = الرجوع في الإلغاء',
  })
  @IsOptional()
  @IsEnum(VoidPolicy)
  policy?: VoidPolicy | null;
}

@InputType()
export class ApiSaveExamAnswerInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => ID) @IsMongoId() question: string;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsMongoId() option?:
    string | null;
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  boolean?: boolean | null;
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(ESSAY_ANSWER_MAX)
  text?: string | null;
}

@InputType()
export class ApiPreparePaperSheetsInput {
  @Field(() => ID) @IsMongoId() exam: string;

  @Field(() => [ID], {
    nullable: true,
    description: 'طلاب بعينهم (إعادة طباعة ورقة) — الغايب = كل طلاب الامتحان',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(2000)
  @IsMongoId({ each: true })
  accounts?: string[] | null;
}

@InputType()
export class ApiCreatePaperScanUploadInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => String)
  @IsString()
  @IsIn([...PAPER_SCAN_MIMES])
  mimetype: string;
  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(PAPER_SCAN_PDF_MAX_BYTES)
  sizeInBytes: number;
}

@InputType()
export class ApiRegisterPaperScansInput {
  @Field(() => ID) @IsMongoId() exam: string;

  @Field(() => [String])
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(PAPER_SCAN_REGISTER_MAX)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  keys: string[];
}

@InputType()
export class ApiPaperMarksInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => Int, { nullable: true, defaultValue: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;
  @Field(() => Int, { nullable: true, defaultValue: 30 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

@InputType()
export class ApiResolvePaperMarkInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => ID) @IsMongoId() attempt: string;
  @Field(() => ID) @IsMongoId() question: string;

  @Field(() => String, {
    nullable: true,
    description: 'معرّف الاختيار، أو true/false، أو null = لم يُجب',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  value?: string | null;
}

@InputType()
export class ApiPreparePaperBlankSheetsInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => Int) @IsInt() @Min(1) @Max(PAPER_BLANK_SHEETS_MAX) count: number;
  @Field(() => Boolean, {
    nullable: true,
    description: 'ورقة عامّة: الطالب بيظلّل رقمه',
  })
  @IsOptional()
  @IsBoolean()
  generic?: boolean;
}

@InputType()
export class ApiAssignPaperSheetInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => Int) @IsInt() @Min(1) copy: number;
  @Field(() => ID) @IsMongoId() platformAccount: string;
}

@InputType()
export class ApiPaperScanLinkUploadInput {
  @Field(() => String) @IsString() @MaxLength(64) token: string;
  @Field(() => String)
  @IsString()
  @IsIn([...PAPER_SCAN_MIMES])
  mimetype: string;
  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(PAPER_SCAN_PDF_MAX_BYTES)
  sizeInBytes: number;
}

@InputType()
export class ApiPaperScanLinkRegisterInput {
  @Field(() => String) @IsString() @MaxLength(64) token: string;

  @Field(() => [String])
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(PAPER_SCAN_REGISTER_MAX)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  keys: string[];
}

@InputType()
export class ApiSetPaperAiReadingInput {
  @Field(() => ID) @IsMongoId() exam: string;
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  aiReading?: boolean;
  @Field(() => PaperAnswerScript, { nullable: true })
  @IsOptional()
  @IsEnum(PaperAnswerScript)
  answerScript?: PaperAnswerScript;
}
