import { UseGuards } from '@nestjs/common';
import { Args, Query, Resolver } from '@nestjs/graphql';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { GetPlatformAnalyticsPeriodService } from 'src/domains/events/events/services';
import { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { TuitionReportService } from 'src/domains/tuition/tuition/services';
import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentPlatformAccess, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { ApiAnalyticsCount, ApiPlatformAnalyticsResponse } from '../models/platform-analytics.model';
import { AnalyticsPeriod, PlatformAction } from '@academyos/enums';

@Resolver()
export class PlatformAnalyticsQuery {
  constructor(
    private readonly getPlatformAnalyticsPeriodService: GetPlatformAnalyticsPeriodService,
    private readonly tuitionReportService: TuitionReportService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_ANALYTICS_READ)
  @Query(() => ApiPlatformAnalyticsResponse, { name: 'platformAnalytics', description: 'عدّادات المنصّة في فترة' })
  async platformAnalytics(
    @Args('period', { type: () => AnalyticsPeriod, defaultValue: AnalyticsPeriod.LAST_30_DAYS }) period: AnalyticsPeriod,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiPlatformAnalyticsResponse> {
    const analytics = await this.getPlatformAnalyticsPeriodService.execute(String(platform._id), period);

    const withTuition = access.isOwner || access.actions.includes(PlatformAction.PLATFORM_TUITION_MANAGE);
    const firstDay = analytics.days[0]?.day;
    const previousStart = firstDay ? new Date(startOfCairoDay(firstDay).getTime() - analytics.days.length * 86_400_000) : null;
    const tuition =
      withTuition && firstDay && previousStart
        ? await this.tuitionReportService.collectedByDay(String(platform._id), previousStart, endOfCairoDay(analytics.days[analytics.days.length - 1].day))
        : null;
    const sumTuition = (keep: (day: string) => boolean) =>
      tuition ? [...tuition].filter(([day]) => keep(day)).reduce((total, [, value]) => total + value, 0) : null;
    const currency = analytics.currency ?? (tuition?.size ? await this.resolvePlatformCurrencyService.execute(platform) : null);

    return {
      success: true,
      message: 'تم جلب التحليلات',
      data: {
        ...analytics,
        currency,
        totals: { counts: toList(analytics.totals.counts), revenueMinor: analytics.totals.revenueMinor, tuitionMinor: sumTuition((day) => day >= firstDay!) },
        previous: { counts: toList(analytics.previous.counts), revenueMinor: analytics.previous.revenueMinor, tuitionMinor: sumTuition((day) => day < firstDay!) },
        days: analytics.days.map((row) => ({ ...row, counts: toList(row.counts), tuitionMinor: tuition ? (tuition.get(row.day) ?? 0) : null })),
      },
    };
  }
}

const toList = (counts: Record<string, number>): ApiAnalyticsCount[] =>
  Object.entries(counts).map(([type, count]) => ({ type, count }));
