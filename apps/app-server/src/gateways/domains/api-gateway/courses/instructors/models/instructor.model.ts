import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';

@ObjectType('ApiInstructor')
export class ApiInstructor {
  @Field(() => ID) _id: string;
  @Field(() => String) scid: string;
  @Field(() => String) slug: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true }) bio: string | null;
  @Field(() => String, { nullable: true, description: '`media://` أو `asset://` زي ما اتخزّن' }) photo: string | null;
  @Field(() => String, { nullable: true, description: 'رابط الصورة الفعلي للعرض في اللوحة' }) photoUrl: string | null;
  @Field(() => [String]) subjects: string[];
  @Field(() => Boolean) visible: boolean;
  @Field(() => Int) position: number;
  @Field(() => Int, { description: 'كل كورساته (مسوّدة ومنشورة)' }) courses: number;
  @Field(() => Int, { description: 'المنشورة بس' }) publishedCourses: number;
  @Field(() => Boolean, { description: 'الملف مربوط بحساب مدرّس فعّل كوده — للّوحة بس، مابيطلعش للزوّار' })
  hasAccount: boolean;
}

@ObjectType('ApiInstructorsResponse')
export class ApiInstructorsResponse extends BaseResponse {
  @Field(() => [ApiInstructor]) instructors: ApiInstructor[];
}

@ObjectType('ApiInstructorResponse')
export class ApiInstructorResponse extends BaseResponse {
  @Field(() => ApiInstructor) instructor: ApiInstructor;
}

@ObjectType('ApiCourseInstructorsResponse')
export class ApiCourseInstructorsResponse extends BaseResponse {
  @Field(() => ID) course: string;
  @Field(() => [ID], { description: 'بالترتيب — الأول رئيسي' }) instructors: string[];
}

@ObjectType('ApiStoreInstructor')
export class ApiStoreInstructor {
  @Field(() => String) slug: string;
  @Field(() => String) href: string;
  @Field(() => String) name: string;
  @Field(() => String, { nullable: true }) title: string | null;
  @Field(() => String, { nullable: true }) bio: string | null;
  @Field(() => String, { nullable: true, description: 'رابط فعلي أو `asset://`' }) photo: string | null;
  @Field(() => [String]) subjects: string[];
  @Field(() => Int, { description: 'الكورسات المنشورة' }) courses: number;
  @Field(() => Number, { nullable: true, description: 'متوسّط نجوم كورساته — `null` من غير آراء' }) ratingAverage: number | null;
  @Field(() => Int) ratingCount: number;
}

@ObjectType('ApiStoreInstructorsResponse')
export class ApiStoreInstructorsResponse extends BaseResponse {
  @Field(() => [ApiStoreInstructor]) instructors: ApiStoreInstructor[];
}

@ObjectType('ApiStoreInstructorResponse')
export class ApiStoreInstructorResponse extends BaseResponse {
  @Field(() => ApiStoreInstructor, { nullable: true, description: '`null` = مش موجود أو مخفي' }) instructor: ApiStoreInstructor | null;
}

@ObjectType('ApiStoreInstructorSlot')
export class ApiStoreInstructorSlot {
  @Field(() => Int, { description: '٠ الأحد … ٦ السبت' }) weekday: number;
  @Field(() => String, { description: 'HH:mm بتوقيت القاهرة' }) start: string;
  @Field(() => String) end: string;
  @Field(() => String) title: string;
  @Field(() => String, { nullable: true, description: 'القاعة · `null` للأونلاين' }) place: string | null;
  @Field(() => Boolean) online: boolean;
  @Field(() => String, { nullable: true }) courseTitle: string | null;
  @Field(() => String, { nullable: true, description: 'للكورس المنشور بس' }) courseSlug: string | null;
  @Field(() => String, { nullable: true }) group: string | null;
}

@ObjectType('ApiStoreInstructorScheduleResponse')
export class ApiStoreInstructorScheduleResponse extends BaseResponse {
  @Field(() => [ApiStoreInstructorSlot]) slots: ApiStoreInstructorSlot[];
}
