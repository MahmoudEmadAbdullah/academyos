import { Field, Float, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ProfileShareActionInput } from '@academyos/enums';

registerEnumType(ProfileShareActionInput, { name: 'ApiProfileShareAction' });

@ObjectType('ApiProfileShareResponse')
export class ApiProfileShareResponse extends BaseResponse {
  @Field(() => Boolean) enabled: boolean;
  @Field(() => String, { nullable: true, description: 'الرابط — `null` لو المشاركة مقفولة. المسار في الستورفرونت `/profile/<token>`' })
  token: string | null;
}

@ObjectType('ApiProfileCourse')
export class ApiProfileCourse {
  @Field(() => String) title: string;
  @Field(() => String) slug: string;
  @Field(() => String, { nullable: true }) cover: string | null;
  @Field(() => Int) completed: number;
  @Field(() => Int) total: number;
  @Field(() => Boolean) finished: boolean;
  @Field(() => Date, { nullable: true }) lastActivityAt: Date | null;
}

@ObjectType('ApiProfileCertificate')
export class ApiProfileCertificate {
  @Field(() => String) courseTitle: string;
  @Field(() => String, { description: 'الكود الخام — صفحة التحقّق `/certificates/<code>`' }) code: string;
  @Field(() => Date) issuedAt: Date;
}

@ObjectType('ApiProfileExam')
export class ApiProfileExam {
  @Field(() => String) title: string;
  @Field(() => Float) score: number;
  @Field(() => Float) maxScore: number;
  @Field(() => Date, { nullable: true }) at: Date | null;
}

@ObjectType('ApiProfileTopic')
export class ApiProfileTopic {
  @Field(() => String) tag: string;
  @Field(() => Int, { description: '٠–١٠٠' }) percent: number;
  @Field(() => Int) answered: number;
}

@ObjectType('ApiProfilePractice')
export class ApiProfilePractice {
  @Field(() => Int) streak: number;
  @Field(() => Int) bestStreak: number;
  @Field(() => Int) answered: number;
  @Field(() => Int) correct: number;
  @Field(() => [ApiProfileTopic], { description: 'الأقوى أولًا' }) topics: ApiProfileTopic[];
}

@ObjectType('ApiStudentProfile')
export class ApiStudentProfile {
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Date) joinedAt: Date;
  @Field(() => [ApiProfileCourse]) courses: ApiProfileCourse[];
  @Field(() => [ApiProfileCertificate]) certificates: ApiProfileCertificate[];
  @Field(() => [ApiProfileExam], { description: 'نتايج معلنة بس — الأحدث أولًا' }) exams: ApiProfileExam[];
  @Field(() => ApiProfilePractice, { nullable: true, description: '`null` لو مادرّبش أصلًا' }) practice: ApiProfilePractice | null;
  @Field(() => Date, { description: 'وقت التجميع — «محدَّث في»' }) generatedAt: Date;
}

@ObjectType('ApiStudentProfileResponse')
export class ApiStudentProfileResponse extends BaseResponse {
  @Field(() => ApiStudentProfile, { nullable: true }) profile: ApiStudentProfile | null;
}
