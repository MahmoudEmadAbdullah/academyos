import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiExamTagStat } from './exam.models';
import { ExamDelivery, ExamKind } from '@academyos/enums';

@ObjectType('ApiLearningExamRow')
export class ApiLearningExamRow {
  @Field(() => ID) exam: string;
  @Field(() => String) title: string;
  @Field(() => ExamKind) kind: ExamKind;
  @Field(() => ExamDelivery) delivery: ExamDelivery;
  @Field(() => Date, { nullable: true }) closesAt: Date | null;
  @Field(() => Int) submitted: number;
  @Field(() => Int) graded: number;
  @Field(() => Int, { description: 'سلّموا ولسه فيه مقالي من غير درجة' })
  pending: number;
  @Field(() => Float, { nullable: true, description: 'متوسّط المصحّح ٠–١' })
  average: number | null;
  @Field(() => Boolean, { description: 'النتايج مفتوحة للطلاب' }) open: boolean;
  @Field(() => Boolean, { description: 'اتقفل وفيه نتايج جاهزة ولسه ماتعلنتش' })
  readyUnreleased: boolean;
  @Field(() => String, { nullable: true }) weakestTag: string | null;
  @Field(() => Float, { nullable: true }) weakestRate: number | null;
}

@ObjectType('ApiLearningTotals')
export class ApiLearningTotals {
  @Field(() => Int) exams: number;
  @Field(() => Int) homework: number;
  @Field(() => Int, { description: 'أوراق متصحّحة' }) graded: number;
  @Field(() => Int) pending: number;
  @Field(() => Float, { nullable: true }) average: number | null;
  @Field(() => Int) readyUnreleased: number;
}

@ObjectType('ApiLearningStudent')
export class ApiLearningStudent {
  @Field(() => ID) platformAccount: string;
  @Field(() => String) name: string;
  @Field(() => Float) average: number;
  @Field(() => Int) exams: number;
}

@ObjectType('ApiLearningOverviewResponse')
export class ApiLearningOverviewResponse extends BaseResponse {
  @Field(() => ApiLearningTotals) totals: ApiLearningTotals;
  @Field(() => [ApiLearningExamRow]) exams: ApiLearningExamRow[];
  @Field(() => [ApiExamTagStat], {
    description: 'الأبواب الأضعف عبر امتحانات الفترة',
  })
  tags: ApiExamTagStat[];
  @Field(() => [ApiLearningStudent], {
    description: 'متوسّطهم تحت الحدّ — الأسوأ أولًا',
  })
  students: ApiLearningStudent[];
}
