import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services/find-platform-account-names.service';
import { GetLearningOverviewService } from 'src/domains/exams/exams/services/get-learning-overview.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  CourseScoped,
  CurrentPlatform,
  RequirePlatformAction,
} from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiLearningOverviewResponse } from '../models/learning.models';
import { AnalyticsPeriod, ExamDelivery, ExamKind, PlatformAction } from '@academyos/enums';

@Resolver()
export class LearningResolver {
  constructor(
    private readonly getLearningOverviewService: GetLearningOverviewService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @CourseScoped(
    'GetLearningOverviewService بـcourseFilter(currentStaffScope())',
  )
  @Query(() => ApiLearningOverviewResponse, {
    name: 'learningOverview',
    description: 'المتابعة التعليمية — الامتحانات والأبواب والطلاب في فترة',
  })
  async learningOverview(
    @Args('period', {
      type: () => AnalyticsPeriod,
      defaultValue: AnalyticsPeriod.LAST_30_DAYS,
    })
    period: AnalyticsPeriod,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiLearningOverviewResponse> {
    const platformId = String(platform._id);
    const data = await this.getLearningOverviewService.execute(
      platformId,
      period,
    );
    const names = await this.findPlatformAccountNamesService.execute(
      platformId,
      data.students.map((row) => row.platformAccount),
    );
    return {
      success: true,
      message: 'تم جلب المتابعة التعليمية',
      totals: data.totals,
      tags: data.tags,
      students: data.students.map((row) => ({
        ...row,
        name: names.get(row.platformAccount) ?? '—',
      })),
      exams: data.exams.map((row) => ({
        exam: String(row.exam._id),
        title: row.exam.title,
        kind: row.exam.kind ?? ExamKind.EXAM,
        delivery: row.exam.delivery ?? ExamDelivery.ONLINE,
        closesAt: row.exam.closesAt ?? null,
        submitted: row.submitted,
        graded: row.graded,
        pending: row.pending,
        average: row.average,
        open: row.open,
        readyUnreleased: row.readyUnreleased,
        weakestTag: row.weakestTag?.tag ?? null,
        weakestRate: row.weakestTag?.successRate ?? null,
      })),
    };
  }
}
