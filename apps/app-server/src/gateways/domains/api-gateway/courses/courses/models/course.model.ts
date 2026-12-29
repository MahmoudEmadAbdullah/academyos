import { ApiCourseRating } from '../../reviews/models/course-review.model';
import { Field, Float, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../../shared/models/pagination.model';
import { CourseAccess, CourseItemType, CourseStatus, LessonKind } from '@academyos/enums';

registerEnumType(CourseStatus, { name: 'ApiCourseStatus' });
registerEnumType(CourseAccess, { name: 'ApiCourseAccess' });
registerEnumType(LessonKind, { name: 'ApiLessonKind' });
registerEnumType(CourseItemType, { name: 'ApiCourseItemType' });

@ObjectType('ApiCourseStats')
export class ApiCourseStats {
  @Field(() => Int) lessons: number;
  @Field(() => Int, { description: 'الدروس اللي فيها محتوى' }) readyLessons: number;
  @Field(() => Int) durationSec: number;
}

@ObjectType('ApiCourse')
export class ApiCourse {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true, description: '`media://` أو `asset://` زي ما اتخزّن' })
  cover: string | null;
  @Field(() => CourseStatus) status: CourseStatus;
  @Field(() => CourseAccess, { nullable: true, description: '`null` = المدرّس لسه ماختارش' })
  access: CourseAccess | null;
  @Field(() => Boolean) certificate: boolean;
  @Field(() => Int) position: number;
  @Field(() => Date, { nullable: true }) publishedAt: Date | null;
  @Field(() => ApiCourseStats, { nullable: true }) stats?: ApiCourseStats | null;
  @Field(() => [ID], { description: 'مدرّسو الكورس بالترتيب (الأول رئيسي) — فاضية = باسم المنصّة' }) instructors: string[];
  @Field(() => [ID], { description: 'تصنيفات الكورس بالترتيب (الأول رئيسي) — فاضية = من غير تصنيف' }) categories: string[];
  @Field(() => Date, { nullable: true }) createdAt?: Date;
  @Field(() => Date, { nullable: true }) updatedAt?: Date;
}

@ObjectType('ApiCourseSection')
export class ApiCourseSection {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID, { nullable: true, description: '`null` = في جذر الكورس' }) parent: string | null;
  @Field(() => String) title: string;
  @Field(() => Int) position: number;
}

@ObjectType('ApiLessonCheckpoint')
export class ApiLessonCheckpoint {
  @Field(() => ID) _id: string;
  @Field(() => Int) atSec: number;
  @Field(() => String) question: string;
  @Field(() => [String]) options: string[];
  @Field(() => Int) correct: number;
}

@ObjectType('ApiLessonAttachment')
export class ApiLessonAttachment {
  @Field(() => ID) _id: string;
  @Field(() => ID) media: string;
  @Field(() => String) title: string;
}

@ObjectType('ApiLesson')
export class ApiLesson {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => ID, { nullable: true, description: '`null` = في جذر الكورس' }) section: string | null;
  @Field(() => String) title: string;
  @Field(() => LessonKind) kind: LessonKind;
  @Field(() => ID, { nullable: true }) media: string | null;
  @Field(() => String, { nullable: true }) body: string | null;
  @Field(() => [ApiLessonAttachment], { description: 'ملفات الدرس بالترتيب — في أي نوع درس' }) attachments: ApiLessonAttachment[];
  @Field(() => Int, { nullable: true }) durationSec: number | null;
  @Field(() => Boolean) preview: boolean;
  @Field(() => Int) position: number;
  @Field(() => Boolean, { description: 'فيه محتوى يتعرض للطالب' }) ready: boolean;
  @Field(() => [ApiLessonCheckpoint], { description: 'أسئلة الفيديو مرتّبة بالوقت — فاضية لغير الفيديو' })
  checkpoints: ApiLessonCheckpoint[];
}

@ObjectType('ApiCourseActionResponse')
export class ApiCourseActionResponse extends BaseResponse {}

@ObjectType('ApiCourseResponse')
export class ApiCourseResponse extends BaseResponse {
  @Field(() => ApiCourse) course: ApiCourse;
}

@ObjectType('ApiCoursesResponse')
export class ApiCoursesResponse extends BaseResponse {
  @Field(() => [ApiCourse]) data: ApiCourse[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType('ApiCourseOutlineResponse')
export class ApiCourseOutlineResponse extends BaseResponse {
  @Field(() => ApiCourse) course: ApiCourse;
  @Field(() => [ApiCourseSection]) sections: ApiCourseSection[];
  @Field(() => [ApiLesson]) lessons: ApiLesson[];
}

@ObjectType('ApiCourseSectionResponse')
export class ApiCourseSectionResponse extends BaseResponse {
  @Field(() => ApiCourseSection) section: ApiCourseSection;
}

@ObjectType('ApiLessonResponse')
export class ApiLessonResponse extends BaseResponse {
  @Field(() => ApiLesson) lesson: ApiLesson;
}

@ObjectType('ApiStoreCourseInstructor')
export class ApiStoreCourseInstructor {
  @Field(() => String) name: string;
  @Field(() => String) slug: string;
  @Field(() => String) href: string;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true, description: 'رابط فعلي أو `asset://`' }) photo: string | null;
  @Field(() => Int, { description: 'كورساته المنشورة في المنصّة' }) courses: number;
}

@ObjectType('ApiStoreCourseCategoryParent')
export class ApiStoreCourseCategoryParent {
  @Field(() => String) name: string;
  @Field(() => String) shortName: string;
  @Field(() => String) slug: string;
  @Field(() => String) href: string;
}

@ObjectType('ApiStoreCourseCategory')
export class ApiStoreCourseCategory extends ApiStoreCourseCategoryParent {
  @Field(() => ApiStoreCourseCategoryParent, { nullable: true, description: 'الأب لو ده تصنيف فرعي' })
  parent: ApiStoreCourseCategoryParent | null;
}

@ObjectType('ApiStoreCourse')
export class ApiStoreCourse {
  @Field(() => String) scid: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => String, { nullable: true }) description: string | null;
  @Field(() => String, { nullable: true, description: 'رابط فعلي أو `asset://`' }) cover: string | null;
  @Field(() => CourseAccess) access: CourseAccess;
  @Field(() => Boolean) certificate: boolean;
  @Field(() => ApiCourseStats) stats: ApiCourseStats;
  @Field(() => ApiCourseRating, { description: 'نجوم الطلاب — من كل الآراء' }) rating: ApiCourseRating;
  @Field(() => [ApiStoreCourseInstructor], { description: 'الظاهرين بالترتيب — الأول رئيسي، وفاضية = باسم المنصّة' })
  instructors: ApiStoreCourseInstructor[];
  @Field(() => [ApiStoreCourseCategory], { description: 'الظاهرة بالترتيب — الأول رئيسي، وفاضية = من غير تصنيف' })
  categories: ApiStoreCourseCategory[];
}

@ObjectType('ApiStoreLesson')
export class ApiStoreLesson {
  @Field(() => ID) _id: string;
  @Field(() => ID, { nullable: true }) section: string | null;
  @Field(() => String) title: string;
  @Field(() => LessonKind) kind: LessonKind;
  @Field(() => Int, { nullable: true }) durationSec: number | null;
  @Field(() => Boolean) preview: boolean;
  @Field(() => Int, { description: 'مشترك مع الأقسام تحت نفس الأب — بيه بيتدمجوا' }) position: number;
}

@ObjectType('ApiStoreCoursesResponse')
export class ApiStoreCoursesResponse extends BaseResponse {
  @Field(() => [ApiStoreCourse]) courses: ApiStoreCourse[];
}

@ObjectType('ApiStoreCourseResponse')
export class ApiStoreCourseResponse extends BaseResponse {
  @Field(() => ApiStoreCourse) course: ApiStoreCourse;
  @Field(() => [ApiCourseSection]) sections: ApiCourseSection[];
  @Field(() => [ApiStoreLesson]) lessons: ApiStoreLesson[];
}

@ObjectType('ApiStorePlayback')
export class ApiStorePlayback {
  @Field(() => String, { description: 'HLS — `master.m3u8` بتوكن تشغيل في المسار' }) manifestUrl: string;
  @Field(() => Date) expiresAt: Date;
  @Field(() => String) watermark: string;
}

@ObjectType('ApiStoreDownload')
export class ApiStoreDownload {
  @Field(() => String) url: string;
  @Field(() => Date) expiresAt: Date;
  @Field(() => String, { description: 'الاسم اللي المدرّس رفع الملف بيه' }) name: string;
  @Field(() => String) mimetype: string;
  @Field(() => Float) sizeInBytes: number;
}

@ObjectType('ApiStoreCheckpoint')
export class ApiStoreCheckpoint {
  @Field(() => ID) _id: string;
  @Field(() => Int) atSec: number;
  @Field(() => String) question: string;
  @Field(() => [String]) options: string[];
  @Field(() => Boolean, { description: 'الطالب جاوبه صح قبل كده — المشغّل مابيقفش عنده' }) passed: boolean;
}

@ObjectType('ApiStoreAttachment')
export class ApiStoreAttachment extends ApiStoreDownload {
  @Field(() => ID) id: string;
}

@ObjectType('ApiStoreLessonContent')
export class ApiStoreLessonContent extends ApiStoreLesson {
  @Field(() => String, { nullable: true }) body: string | null;
  @Field(() => Boolean, { description: 'المحتوى لسه مش متاح (الفيديو بيتجهّز، أو الملف اتشال من المكتبة)' })
  mediaPending: boolean;
  @Field(() => ApiStorePlayback, { nullable: true, description: 'فيديو جاهز للتشغيل — null لغير ذلك' })
  playback: ApiStorePlayback | null;
  @Field(() => ApiStoreDownload, { nullable: true, description: 'ملف الدرس — null لغير دروس الملفات' })
  download: ApiStoreDownload | null;
  @Field(() => [ApiStoreAttachment], { description: 'ملفات الدرس جنب الفيديو والنصّ — كل واحد برابط محمي' })
  attachments: ApiStoreAttachment[];
  @Field(() => [ApiStoreCheckpoint], { description: 'أسئلة الفيديو مرتّبة بالوقت — من غير الإجابات' })
  checkpoints: ApiStoreCheckpoint[];
}

@ObjectType('ApiStoreLessonResponse')
export class ApiStoreLessonResponse extends BaseResponse {
  @Field(() => ApiStoreCourse) course: ApiStoreCourse;
  @Field(() => ApiStoreLessonContent) lesson: ApiStoreLessonContent;
}
