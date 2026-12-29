import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ResolvePlatformCurrencyService } from 'src/domains/commerce/offers/services/resolve-platform-currency.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { TuitionFollowUpService, TuitionReportService } from 'src/domains/tuition/tuition/services';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiTuitionReportInput, ApiTuitionReportResponse } from './tuition-report.models';
import { ApiRemindTuitionInput, ApiRemindTuitionResponse, ApiTuitionUnpaidInput, ApiTuitionUnpaidResponse } from './tuition-follow-up.models';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class TuitionFollowUpResolver {
  constructor(
    private readonly tuitionFollowUpService: TuitionFollowUpService,
    private readonly resolvePlatformCurrencyService: ResolvePlatformCurrencyService,
    private readonly tuitionReportService: TuitionReportService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_MANAGE)
  @Query(() => ApiTuitionReportResponse, { name: 'tuitionReport', description: 'تقرير التحصيل لفترة — المحصّل والنسبة والكورسات والمجموعات والموظّفين والخصومات والمتأخّرات' })
  async tuitionReport(
    @Args('input', { type: () => ApiTuitionReportInput, nullable: true }) input: ApiTuitionReportInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiTuitionReportResponse> {
    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    const report = await this.tuitionReportService.execute(String(platform._id), currency, { from: input?.from, to: input?.to });
    return { success: true, message: 'تم جلب التقرير', currency, ...report };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Query(() => ApiTuitionUnpaidResponse, { name: 'tuitionUnpaid', description: 'الطلاب اللي عليهم رسوم في شهر — بالكورس والمجموعة والمبلغ' })
  async tuitionUnpaid(
    @Args('input', { type: () => ApiTuitionUnpaidInput, nullable: true }) input: ApiTuitionUnpaidInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiTuitionUnpaidResponse> {
    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    const result = await this.tuitionFollowUpService.unpaid(String(platform._id), currency, { month: input?.month, course: input?.course, group: input?.group });
    return { success: true, message: 'تم جلب القائمة', currency, ...result };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_TUITION_COLLECT)
  @Mutation(() => ApiRemindTuitionResponse, { name: 'remindTuition', description: 'تذكير وليّ الأمر بالرسوم — بريد من السيرفر، أو رابط واتساب من رقم السنتر' })
  async remindTuition(
    @Args('input') input: ApiRemindTuitionInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiRemindTuitionResponse> {
    const currency = await this.resolvePlatformCurrencyService.execute(platform);
    const { results } = await this.tuitionFollowUpService.remind(String(platform._id), String(userId), currency, input);
    const sent = results.filter((row) => row.status === 'sent').length;
    return { success: true, message: sent ? 'تم إرسال التذكير' : 'لم يُرسَل أي تذكير', results, sent };
  }
}
