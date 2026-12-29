import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { AnalyticsPeriod, CourseAccess, CourseStatus, LessonKind } from '@academyos/enums';

@ObjectType()
export class ApiPerformanceCourse {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => CourseStatus) status: CourseStatus;
  @Field(() => CourseAccess, { nullable: true }) access: CourseAccess | null;
}

@ObjectType()
export class ApiCoursePerformance {
  @Field(() => ApiPerformanceCourse) course: ApiPerformanceCourse;

  @Field(() => Int, { description: 'الدروس الجاهزة دلوقتي' }) lessons: number;
  @Field(() => Int, { description: 'زوّار فتحوا صفحة الكورس في الفترة' }) viewers: number;
  @Field(() => Int, { description: 'منهم اللي مادخلش الكورس' }) viewersNotEnrolled: number;
  @Field(() => Int, { description: 'معاهم وصول أو بدأوا' }) students: number;
  @Field(() => Int) started: number;
  @Field(() => Int, { description: 'قفلوا كل الدروس الجاهزة' }) completed: number;
  @Field(() => Int, { description: 'بدأوا ولسه ماخلّصوش' }) inProgress: number;
  @Field(() => Int, { description: 'معاهم وصول ومافتحوش ولا درس' }) notStarted: number;
}

@ObjectType()
export class ApiCoursesPerformance {
  @Field(() => AnalyticsPeriod, { description: 'فترة الزيارات — أرقام التعلّم حالة مش فترة' })
  period: AnalyticsPeriod;

  @Field(() => [ApiCoursePerformance]) courses: ApiCoursePerformance[];
}

@ObjectType()
export class ApiCoursesPerformanceResponse extends BaseResponse {
  @Field(() => ApiCoursesPerformance, { nullable: true })
  data?: ApiCoursesPerformance;
}

@ObjectType()
export class ApiLessonEngagement {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => LessonKind) kind: LessonKind;
  @Field(() => Int) started: number;
  @Field(() => Int) completed: number;

  @Field(() => Int, { nullable: true, description: 'متوسّط إنجاز اللي فتحوه ٠–١٠٠ — null لو محدّش فتحه' })
  averagePercent: number | null;
}

@ObjectType()
export class ApiLearnerLessonCell {
  @Field(() => ID) lesson: string;
  @Field(() => Int, { description: '٠–١٠٠' }) percent: number;
  @Field(() => Boolean) completed: boolean;
}

@ObjectType()
export class ApiLearnerProgress {
  @Field(() => ID) platformAccount: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Int) completedLessons: number;
  @Field(() => Date, { nullable: true }) lastActivityAt: Date | null;

  @Field(() => [ApiLearnerLessonCell], { description: 'الدروس اللي فتحها بس' })
  cells: ApiLearnerLessonCell[];
}

@ObjectType()
export class ApiCourseLearnersProgress {
  @Field(() => ApiPerformanceCourse) course: ApiPerformanceCourse;
  @Field(() => [ApiLessonEngagement], { description: 'بترتيب ما الطالب بيشوفها' }) lessons: ApiLessonEngagement[];
  @Field(() => [ApiLearnerProgress], { description: 'الأنشط أولًا' }) learners: ApiLearnerProgress[];
}

@ObjectType()
export class ApiCourseLearnersProgressResponse extends BaseResponse {
  @Field(() => ApiCourseLearnersProgress, { nullable: true })
  data?: ApiCourseLearnersProgress;

  @Field(() => ApiPaginationInfo, { nullable: true })
  pagination?: ApiPaginationInfo;
}

@ObjectType()
export class ApiHeatBucket {
  @Field(() => Int, { description: 'بداية الشريحة بالثواني' }) atSec: number;
  @Field(() => Int, { description: 'طلاب شافوا الشريحة' }) viewers: number;
  @Field(() => Int, { description: 'طلاب ماخلّصوش ووقفوا هنا' }) stopped: number;
  @Field(() => Int, { description: 'مرّات إعادة الشريحة (غير أول مشاهدة) من الطلاب اللي ليهم عدّاد' }) replays: number;
}

@ObjectType()
export class ApiHeatReplay {
  @Field(() => Int) atSec: number;
  @Field(() => Int, { description: 'مرّات الإعادة' }) times: number;
  @Field(() => Int, { description: 'طلاب أعادوها مرّة على الأقل' }) students: number;
}

@ObjectType()
export class ApiHeatInsight {
  @Field(() => Int) atSec: number;
  @Field(() => Int) students: number;
}

@ObjectType()
export class ApiHeatCheckpoint {
  @Field(() => Int) atSec: number;
  @Field(() => String) question: string;
}

@ObjectType()
export class ApiHeatLesson {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
}

@ObjectType()
export class ApiLessonHeatmap {
  @Field(() => ApiHeatLesson) lesson: ApiHeatLesson;
  @Field(() => Int) durationSec: number;
  @Field(() => Int, { description: 'طلاب ليهم مشاهدة فعلية — المقام لكل النسب' }) viewers: number;
  @Field(() => Int) completed: number;
  @Field(() => Int, { description: 'متوسّط اللي اتشاف ٠–١٠٠' }) averagePercent: number;
  @Field(() => Int, { description: 'اللي وصلوا لآخر شريحة ٠–١٠٠' }) endPercent: number;
  @Field(() => [ApiHeatBucket]) buckets: ApiHeatBucket[];
  @Field(() => ApiHeatInsight, { nullable: true }) biggestDrop: ApiHeatInsight | null;
  @Field(() => ApiHeatInsight, { nullable: true, description: 'جزء في النص بيتخطّوه' }) skipped: ApiHeatInsight | null;
  @Field(() => ApiHeatReplay, { nullable: true, description: 'أكتر شريحة اتعادت' }) mostReplayed: ApiHeatReplay | null;
  @Field(() => Int, { description: 'طلاب ليهم عدّاد إعادة — العدّاد أحدث من المشاهدة القديمة' }) tracked: number;
  @Field(() => [ApiHeatCheckpoint]) checkpoints: ApiHeatCheckpoint[];
  @Field(() => Boolean, { description: 'الخريطة على أحدث الطلاب نشاطًا بس' }) sampled: boolean;
}

@ObjectType()
export class ApiLessonHeatmapResponse extends BaseResponse {
  @Field(() => ApiLessonHeatmap, { nullable: true })
  data?: ApiLessonHeatmap;
}
