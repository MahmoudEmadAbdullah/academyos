import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { CourseReviewStatus } from '@academyos/enums';

registerEnumType(CourseReviewStatus, { name: 'ApiCourseReviewStatus' });

@ObjectType('ApiCourseRating')
export class ApiCourseRating {
  @Field(() => Int) count: number;
  @Field(() => Number, { nullable: true, description: 'بخانة عشرية — `null` من غير آراء' }) average: number | null;
  @Field(() => [Int], { description: '[١ نجمة … ٥ نجوم]' }) breakdown: number[];
}

@ObjectType('ApiPublicCourseReview')
export class ApiPublicCourseReview {
  @Field(() => ID) _id: string;
  @Field(() => Int) rating: number;
  @Field(() => String) comment: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Boolean, { description: 'أتمّ الكورس وقت ما كتب' }) completed: boolean;
  @Field(() => Date) createdAt: Date;
}

@ObjectType('ApiStoreCourseReviewsResponse')
export class ApiStoreCourseReviewsResponse extends BaseResponse {
  @Field(() => ApiCourseRating) rating: ApiCourseRating;
  @Field(() => [ApiPublicCourseReview]) reviews: ApiPublicCourseReview[];
  @Field(() => Int, { description: 'عدد الآراء المعروضة (الموافَق عليها)' }) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) pages: number;
}

@ObjectType('ApiMyCourseReview')
export class ApiMyCourseReview {
  @Field(() => Int) rating: number;
  @Field(() => String) comment: string;
  @Field(() => CourseReviewStatus) status: CourseReviewStatus;
  @Field(() => Date) updatedAt: Date;
}

@ObjectType('ApiMyCourseReviewResponse')
export class ApiMyCourseReviewResponse extends BaseResponse {
  @Field(() => Boolean, { description: 'يقدر يكتب أو يعدّل دلوقتي' }) allowed: boolean;
  @Field(() => String, { nullable: true, description: '`NO_ACCESS` · `NOT_STARTED` لو مش مسموح' }) reason: string | null;
  @Field(() => ApiMyCourseReview, { nullable: true }) review: ApiMyCourseReview | null;
}

@ObjectType('ApiCourseReviewStudent')
export class ApiCourseReviewStudent {
  @Field(() => ID) _id: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => String, { nullable: true }) phone: string | null;
}

@ObjectType('ApiCourseReviewCourse')
export class ApiCourseReviewCourse {
  @Field(() => ID) _id: string;
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
}

@ObjectType('ApiCourseReview')
export class ApiCourseReview {
  @Field(() => ID) _id: string;
  @Field(() => Int) rating: number;
  @Field(() => String) comment: string;
  @Field(() => CourseReviewStatus) status: CourseReviewStatus;
  @Field(() => Boolean) completed: boolean;
  @Field(() => ApiCourseReviewStudent, { nullable: true }) student: ApiCourseReviewStudent | null;
  @Field(() => ApiCourseReviewCourse, { nullable: true }) course: ApiCourseReviewCourse | null;
  @Field(() => Date) createdAt: Date;
  @Field(() => Date) updatedAt: Date;
  @Field(() => Date, { nullable: true }) moderatedAt: Date | null;
}

@ObjectType('ApiCourseReviewCounts')
export class ApiCourseReviewCounts {
  @Field(() => Int) pending: number;
  @Field(() => Int) approved: number;
  @Field(() => Int) hidden: number;
}

@ObjectType('ApiCourseReviewsResponse')
export class ApiCourseReviewsResponse extends BaseResponse {
  @Field(() => [ApiCourseReview]) reviews: ApiCourseReview[];
  @Field(() => ApiCourseReviewCounts) counts: ApiCourseReviewCounts;
  @Field(() => ApiCourseRating, { description: 'نجوم النطاق (المنصّة أو الكورس المختار) من كل الحالات' }) rating: ApiCourseRating;
  @Field(() => Int) total: number;
  @Field(() => Int) page: number;
  @Field(() => Int) pages: number;
}

@ObjectType('ApiCourseReviewResponse')
export class ApiCourseReviewResponse extends BaseResponse {
  @Field(() => ApiCourseReview) review: ApiCourseReview;
}
