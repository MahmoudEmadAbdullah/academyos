import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CHECKPOINT_MAX_OPTIONS, CHECKPOINT_MIN_OPTIONS, CHECKPOINT_OPTION_MAX, CHECKPOINT_QUESTION_MAX, MAX_LESSON_CHECKPOINTS } from 'src/shared/constants';
import { ApiPaginationInput } from '../../../shared/inputs/pagination.input';
import { CATEGORY_LIMITS, LESSON_ATTACHMENTS_MAX } from '@academyos/constants';
import { CourseAccess, CourseItemType, CourseStatus, LessonKind } from '@academyos/enums';

@InputType('ApiFindCoursesInput')
export class ApiFindCoursesInput extends ApiPaginationInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() search?: string;
  @Field(() => CourseStatus, { nullable: true }) @IsOptional() @IsEnum(CourseStatus) status?: CourseStatus;

  @Field(() => [ID], { nullable: true, description: 'المختارة في الـpicker — بترجع أول الصفحة الأولى' })
  @IsOptional() @IsArray() @ArrayMaxSize(100) @IsString({ each: true })
  selected?: string[];

  @Field(() => ID, { nullable: true, description: 'كورسات تصنيف — الأب بيجيب كورسات أبنائه كمان' })
  @IsOptional() @IsString()
  category?: string | null;

  @Field(() => Boolean, { nullable: true, description: 'الكورسات اللي مالهاش ولا تصنيف' })
  @IsOptional() @IsBoolean()
  uncategorized?: boolean | null;

  @Field(() => Boolean, {
    nullable: true,
    description: 'مع `category`: كورسات التصنيف نفسه بس من غير أبنائه وأبيه — مجلّد المرحلة في اللوحة، وصفوفها مجلّدات جنبها',
  })
  @IsOptional() @IsBoolean()
  exactCategory?: boolean | null;

  @Field(() => Boolean, { nullable: true, description: 'الأحدث تعديلًا أول — «آخر ما عُدّل» في اللوحة' })
  @IsOptional() @IsBoolean()
  recent?: boolean | null;
}

@InputType('ApiCreateCourseInput')
export class ApiCreateCourseInput {
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(150) title: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) slug?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @Field(() => ID, { description: 'مدرّس الكورس — إجباري، وهو اللي بيشوف الكورس وطلابه لو له حساب مقيّد' })
  @IsString() @IsNotEmpty()
  instructor: string;

  @Field(() => [ID], { nullable: true, description: 'تصنيفات الكورس من أوّله (الأول رئيسي) — «كورس جديد» من جوّه مجلّد. الغايب = من غير تصنيف' })
  @IsOptional() @IsArray() @ArrayMaxSize(CATEGORY_LIMITS.perCourse) @IsString({ each: true })
  categories?: string[] | null;
}

@InputType('ApiUpdateCourseInput')
export class ApiUpdateCourseInput {
  @Field(() => ID) @IsString() course: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(150) title?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(80) slug?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(5000) description?: string | null;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(500) cover?: string | null;
  @Field(() => CourseAccess, { nullable: true }) @IsOptional() @IsEnum(CourseAccess) access?: CourseAccess | null;
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() certificate?: boolean;
}

@InputType('ApiCreateCourseSectionInput')
export class ApiCreateCourseSectionInput {
  @Field(() => ID) @IsString() course: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(150) title: string;
  @Field(() => ID, { nullable: true, description: 'قسم رئيسي — القسم الفرعي مايتقسمش' })
  @IsOptional() @IsString() parent?: string;
}

@InputType('ApiCreateLessonInput')
export class ApiCreateLessonInput {
  @Field(() => ID) @IsString() course: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(150) title: string;
  @Field(() => LessonKind) @IsEnum(LessonKind) kind: LessonKind;
  @Field(() => ID, { nullable: true }) @IsOptional() @IsString() section?: string;
}

@InputType('ApiLessonCheckpointInput')
export class ApiLessonCheckpointInput {
  @Field(() => ID, { nullable: true, description: 'سؤال موجود — الغايب = سؤال جديد' })
  @IsOptional() @IsString() id?: string;

  @Field(() => Int, { description: 'الثانية اللي الفيديو بيقف عندها' })
  @IsInt() @Min(1) @Max(360_000) atSec: number;

  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(CHECKPOINT_QUESTION_MAX) question: string;

  @Field(() => [String])
  @IsArray() @ArrayMinSize(CHECKPOINT_MIN_OPTIONS) @ArrayMaxSize(CHECKPOINT_MAX_OPTIONS)
  @IsString({ each: true }) @MaxLength(CHECKPOINT_OPTION_MAX, { each: true })
  options: string[];

  @Field(() => Int, { description: 'فهرس الإجابة الصح في `options`' })
  @IsInt() @Min(0) @Max(CHECKPOINT_MAX_OPTIONS - 1) correct: number;
}

@InputType('ApiUpdateLessonInput')
export class ApiUpdateLessonInput {
  @Field(() => ID) @IsString() lesson: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(150) title?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(50000) body?: string | null;
  @Field(() => ID, { nullable: true, description: 'ملف من مكتبة المنصّة — `null` بيشيله' })
  @IsOptional() @IsString() media?: string | null;
  @Field(() => [ID], { nullable: true, description: 'ملفات الدرس **كلها** بالترتيب — `[]` بتشيلها، والغايب مابيلمسهاش' })
  @IsOptional() @IsArray() @ArrayMaxSize(LESSON_ATTACHMENTS_MAX) @IsString({ each: true }) attachments?: string[];
  @Field(() => Boolean, { nullable: true }) @IsOptional() @IsBoolean() preview?: boolean;

  @Field(() => [ApiLessonCheckpointInput], {
    nullable: true,
    description: 'أسئلة الفيديو **كلها** — اللي مش في القايمة بيتشال، و`[]` بتمسحها. الغايب مابيلمسهاش',
  })
  @IsOptional() @IsArray() @ArrayMaxSize(MAX_LESSON_CHECKPOINTS)
  @ValidateNested({ each: true }) @Type(() => ApiLessonCheckpointInput)
  checkpoints?: ApiLessonCheckpointInput[];
}

@InputType('ApiCourseItemInput')
export class ApiCourseItemInput {
  @Field(() => CourseItemType) @IsEnum(CourseItemType) type: CourseItemType;
  @Field(() => ID) @IsString() id: string;
}

@InputType('ApiMoveCourseItemInput')
export class ApiMoveCourseItemInput {
  @Field(() => ApiCourseItemInput) @ValidateNested() @Type(() => ApiCourseItemInput) item: ApiCourseItemInput;
  @Field(() => ID, { nullable: true, description: '`null` = جذر الكورس' })
  @IsOptional() @IsString() target?: string | null;
}

@InputType('ApiReorderCourseItemsInput')
export class ApiReorderCourseItemsInput {
  @Field(() => ID) @IsString() course: string;
  @Field(() => ID, { nullable: true, description: '`null` = جذر الكورس' })
  @IsOptional() @IsString() parent?: string | null;
  @Field(() => [ApiCourseItemInput])
  @IsArray() @ArrayMaxSize(500) @ValidateNested({ each: true }) @Type(() => ApiCourseItemInput)
  items: ApiCourseItemInput[];
}
