import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { AnalyticsPeriod } from '@academyos/enums';

@ObjectType()
export class ApiAnalyticsCount {
  @Field(() => String)
  type: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class ApiAnalyticsTotals {
  @Field(() => [ApiAnalyticsCount])
  counts: ApiAnalyticsCount[];

  @Field(() => Float)
  revenueMinor: number;

  @Field(() => Float, { nullable: true })
  tuitionMinor?: number | null;
}

@ObjectType()
export class ApiAnalyticsDay extends ApiAnalyticsTotals {
  @Field(() => String, { description: 'YYYY-MM-DD بتوقيت القاهرة' })
  day: string;
}

@ObjectType()
export class ApiAnalyticsSource {
  @Field(() => String, { description: 'utm_source أو دومين الإحالة أو direct' })
  source: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class ApiBreakdownRow {
  @Field(() => String) key: string;
  @Field(() => Int) count: number;
}

@ObjectType()
export class ApiAnalyticsBreakdown {
  @Field(() => String, { description: 'device · browser · os · country · city' })
  dimension: string;

  @Field(() => [ApiBreakdownRow], { description: 'الأكتر أولًا — أعلى عشرة' })
  rows: ApiBreakdownRow[];
}

@ObjectType()
export class ApiPlatformAnalytics {
  @Field(() => AnalyticsPeriod)
  period: AnalyticsPeriod;

  @Field(() => String)
  from: string;

  @Field(() => String)
  to: string;

  @Field(() => String, { nullable: true })
  currency: string | null;

  @Field(() => ApiAnalyticsTotals)
  totals: ApiAnalyticsTotals;

  @Field(() => ApiAnalyticsTotals, { description: 'نفس عدد الأيام قبل الفترة مباشرةً' })
  previous: ApiAnalyticsTotals;

  @Field(() => [ApiAnalyticsDay], { description: 'الأقدم أولًا، وكل يوم موجود حتى لو فاضي' })
  days: ApiAnalyticsDay[];

  @Field(() => [ApiAnalyticsSource], { description: 'زيارات الفترة حسب مصدرها — الأكتر أولًا' })
  sources: ApiAnalyticsSource[];

  @Field(() => [ApiAnalyticsBreakdown], { description: 'الزيارات حسب الجهاز والمتصفّح والنظام والدولة والمدينة' })
  breakdowns: ApiAnalyticsBreakdown[];
}

@ObjectType()
export class ApiPlatformAnalyticsResponse extends BaseResponse {
  @Field(() => ApiPlatformAnalytics)
  data: ApiPlatformAnalytics;
}
