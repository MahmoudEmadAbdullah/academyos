import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { JsonScalar } from 'src/gateways/shared/scalars/json.scalar';
import { InsightSeverity, InsightSource, PlatformStage } from '@academyos/enums';

@ObjectType()
export class ApiLocalizedText {
  @Field(() => String) ar: string;
  @Field(() => String) en: string;
}

@ObjectType()
export class ApiInsightScores {
  @Field(() => Int, { nullable: true }) overall: number | null;
  @Field(() => Int, { nullable: true }) content: number | null;
  @Field(() => Int, { nullable: true }) traffic: number | null;
  @Field(() => Int, { nullable: true }) conversion: number | null;
  @Field(() => Int, { nullable: true }) engagement: number | null;
  @Field(() => Int, { nullable: true }) completion: number | null;
}

@ObjectType()
export class ApiInsightNote {
  @Field(() => ApiLocalizedText) title: ApiLocalizedText;
  @Field(() => ApiLocalizedText) description: ApiLocalizedText;
  @Field(() => InsightSeverity) severity: InsightSeverity;
}

@ObjectType()
export class ApiInsightRecommendation {
  @Field(() => ApiLocalizedText) title: ApiLocalizedText;
  @Field(() => ApiLocalizedText) reason: ApiLocalizedText;
  @Field(() => String, { nullable: true, description: 'مفتاح من INSIGHT_ACTIONS — اللوحة بتحوّله لمسار' })
  action: string | null;
}

@ObjectType()
export class ApiPlatformInsight {
  @Field(() => ID) _id: string;
  @Field(() => InsightSource) source: InsightSource;
  @Field(() => String) periodStart: string;
  @Field(() => String) periodEnd: string;
  @Field(() => PlatformStage) stage: PlatformStage;
  @Field(() => ApiInsightScores) scores: ApiInsightScores;

  @Field(() => JsonScalar) numbers: Record<string, number>;

  @Field(() => ApiLocalizedText, { nullable: true, description: 'null = التحليل اتبنى من غير نموذج' })
  summary: ApiLocalizedText | null;

  @Field(() => [ApiInsightNote]) insights: ApiInsightNote[];
  @Field(() => [ApiInsightRecommendation]) recommendations: ApiInsightRecommendation[];
  @Field(() => Date) createdAt: Date;
}

@ObjectType()
export class ApiPlatformInsightsResponse extends BaseResponse {
  @Field(() => [ApiPlatformInsight], { description: 'الأحدث أولًا' })
  data: ApiPlatformInsight[];
}
