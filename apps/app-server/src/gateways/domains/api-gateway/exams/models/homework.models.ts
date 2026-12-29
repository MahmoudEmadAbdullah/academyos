import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AttemptStatus, ExamStatus } from '@academyos/enums';

@ObjectType('ApiLessonHomework')
export class ApiLessonHomework {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => ExamStatus) status: ExamStatus;
  @Field(() => Date, { nullable: true }) opensAt: Date | null;
  @Field(() => Date, { nullable: true }) closesAt: Date | null;
}

@ObjectType('ApiFollowUpSubmission')
export class ApiFollowUpSubmission {
  @Field(() => AttemptStatus) status: AttemptStatus;
  @Field(() => Float, { nullable: true }) score: number | null;
  @Field(() => Float, { nullable: true }) maxScore: number | null;
  @Field(() => Date, { nullable: true }) submittedAt: Date | null;
}

@ObjectType('ApiLessonFollowUpRow')
export class ApiLessonFollowUpRow {
  @Field(() => ID) student: string;
  @Field(() => String) name: string;
  @Field(() => Boolean, { description: 'فتح الدرس' }) opened: boolean;
  @Field(() => Float, {
    nullable: true,
    description: 'تغطية الفيديو ٠–١ — null = غير متاح (نصّ أو ملف)',
  })
  coverage: number | null;
  @Field(() => Boolean, {
    description: 'الدرس خلص (`lessonCompletion` — درس بواجب = التسليم)',
  })
  completed: boolean;
  @Field(() => Date, { nullable: true }) lastSeenAt: Date | null;
  @Field(() => String, {
    description:
      'none (من غير واجب) · not_started · in_progress · submitted · graded · missed (الميعاد عدّى)',
  })
  homeworkState: string;
  @Field(() => ApiFollowUpSubmission, { nullable: true })
  submission: ApiFollowUpSubmission | null;
}

@ObjectType('ApiLessonFollowUpResponse')
export class ApiLessonFollowUpResponse extends BaseResponse {
  @Field(() => ID) lesson: string;
  @Field(() => String) lessonTitle: string;
  @Field(() => ApiLessonHomework, {
    nullable: true,
    description: 'الواجب المنشور للدرس',
  })
  homework: ApiLessonHomework | null;
  @Field(() => [ApiLessonFollowUpRow]) rows: ApiLessonFollowUpRow[];
}
