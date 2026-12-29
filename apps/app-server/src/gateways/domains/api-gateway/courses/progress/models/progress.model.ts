import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiLessonProgress')
export class ApiLessonProgress {
  @Field(() => ID) lesson: string;
  @Field(() => Int, { description: 'الثواني المتفرَّج عليها فعلًا — من غير إعادة' }) watchedSec: number;
  @Field(() => Int, { description: 'مدّة الفيديو وقت أول نبضة — `0` للنصّي والملف' }) durationSec: number;
  @Field(() => Int, { description: '«كمّل من مكانك»' }) lastPositionSec: number;
  @Field(() => Date, { nullable: true, description: '`null` = لسه ما اتقفلش' }) completedAt: Date | null;
}

@ObjectType('ApiCourseCompletion')
export class ApiCourseCompletion {
  @Field(() => Int) total: number;
  @Field(() => Int) completed: number;
  @Field(() => Float, { description: '`0`–`1`' }) ratio: number;
  @Field(() => Boolean, { description: 'كل الدروس الجاهزة اتقفلت' }) finished: boolean;
}

@ObjectType('ApiLessonProgressResponse')
export class ApiLessonProgressResponse extends BaseResponse {
  @Field(() => ApiLessonProgress) progress: ApiLessonProgress;
  @Field(() => ApiCourseCompletion) completion: ApiCourseCompletion;
}

@ObjectType('ApiCheckpointAnswerResponse')
export class ApiCheckpointAnswerResponse extends BaseResponse {
  @Field(() => Boolean) correct: boolean;
  @Field(() => Boolean, { description: 'السؤال اتقفل — الفيديو يكمّل' }) passed: boolean;
  @Field(() => Int) attempts: number;
}

@ObjectType('ApiCourseProgressResponse')
export class ApiCourseProgressResponse extends BaseResponse {
  @Field(() => [ApiLessonProgress], { description: 'الدروس اللي الطالب بدأها — اللي مش هنا ما اتفتحتش' })
  lessons: ApiLessonProgress[];

  @Field(() => ApiCourseCompletion) completion: ApiCourseCompletion;

  @Field(() => String, {
    nullable: true,
    description: 'كود شهادة الطالب في الكورس ده — `null` لو ما اتصدرتش',
  })
  certificateCode: string | null;
}

@ObjectType('ApiStudentCourseProgress')
export class ApiStudentCourseProgress {
  @Field(() => ID) course: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => Boolean, { description: 'الكورس بيدّي شهادة' }) certificate: boolean;
  @Field(() => ApiCourseCompletion) completion: ApiCourseCompletion;
  @Field(() => Date, { nullable: true, description: 'آخر نشاط — الترتيب عليه' })
  lastActivityAt: Date | null;
}

@ObjectType('ApiStudentProgressResponse')
export class ApiStudentProgressResponse extends BaseResponse {
  @Field(() => [ApiStudentCourseProgress], { description: 'الكورسات اللي بدأها بس' })
  courses: ApiStudentCourseProgress[];
}

@ObjectType('ApiCheckpointChoice')
export class ApiCheckpointChoice {
  @Field(() => Int, { description: 'فهرس الاختيار وقت الإجابة' }) option: number;
  @Field(() => String, { description: 'نص الاختيار زي ما الطالب شافه' }) text: string;
  @Field(() => Boolean) correct: boolean;
  @Field(() => Date) at: Date;
}

@ObjectType('ApiCheckpointStudentAnswer')
export class ApiCheckpointStudentAnswer {
  @Field(() => ID, { description: '`ApiLessonCheckpoint._id`' }) checkpoint: string;
  @Field(() => Int, { description: 'كل المحاولات لحد أول إجابة صح' }) attempts: number;
  @Field(() => Boolean) passed: boolean;
  @Field(() => Date, { nullable: true }) passedAt: Date | null;
  @Field(() => [ApiCheckpointChoice], {
    description: 'اللي اختاره بالترتيب — فاضية للمحاولات الأقدم من تسجيل الاختيارات، وبسقف عشرين',
  })
  choices: ApiCheckpointChoice[];
}

@ObjectType('ApiCheckpointStudent')
export class ApiCheckpointStudent {
  @Field(() => ID) _id: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('ApiCheckpointStudentRow')
export class ApiCheckpointStudentRow {
  @Field(() => ApiCheckpointStudent) student: ApiCheckpointStudent;
  @Field(() => [ApiCheckpointStudentAnswer]) answers: ApiCheckpointStudentAnswer[];
  @Field(() => Date, { nullable: true }) lastActivityAt: Date | null;
}

@ObjectType('ApiLessonCheckpointAnswersResponse')
export class ApiLessonCheckpointAnswersResponse extends BaseResponse {
  @Field(() => [ApiCheckpointStudentRow], { description: 'الطلاب اللي جاوبوا — الأحدث نشاطًا الأول' })
  students: ApiCheckpointStudentRow[];
}
