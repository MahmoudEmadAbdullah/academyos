import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ABANDONED_WINDOW_MS, NUDGE_COOLDOWN_MS } from 'src/shared/constants';
import { toApiMethod } from '../commerce/orders/models/order.mapper';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import {
  FindAbandonedCheckoutsService,
  FindAtRiskStudentsService,
  NudgeOutcome,
  RetentionSettingsService,
  SendStudentNudgesService,
} from 'src/domains/retention/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import {
  ApiAbandonedCheckoutsResponse,
  ApiAtRiskStudentsInput,
  ApiAtRiskStudentsResponse,
  ApiNudgeCheckoutsInput,
  ApiNudgeResponse,
  ApiNudgeStudentsInput,
  ApiRetentionSettingsInput,
  ApiRetentionSettingsResponse,
} from './retention.models';
import { PlatformAction } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;

@Resolver()
export class RetentionResolver {
  constructor(
    private readonly findAtRiskStudentsService: FindAtRiskStudentsService,
    private readonly findAbandonedCheckoutsService: FindAbandonedCheckoutsService,
    private readonly sendStudentNudgesService: SendStudentNudgesService,
    private readonly retentionSettingsService: RetentionSettingsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @Query(() => ApiAtRiskStudentsResponse, {
    name: 'atRiskStudents',
    description: 'طلاب معاهم وصول ووقفوا أو مابدأوش، أو اشتراكهم بيخلص قريب',
  })
  async atRiskStudents(
    @Args('input', { type: () => ApiAtRiskStudentsInput, nullable: true }) input: ApiAtRiskStudentsInput | null,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAtRiskStudentsResponse> {
    const result = await this.findAtRiskStudentsService.execute(String(platform._id), input ?? {});
    return {
      success: true,
      message: 'تم جلب الطلاب',
      ...result,
      cooldownDays: NUDGE_COOLDOWN_MS / DAY_MS,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiNudgeResponse, { name: 'nudgeStudents', description: 'بريد «دروسك في انتظارك» لطلاب وقفوا' })
  async nudgeStudents(
    @Args('input') input: ApiNudgeStudentsInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiNudgeResponse> {
    const outcome = await this.sendStudentNudgesService.inactive(String(platform._id), input.platformAccounts, String(userId));
    return { success: true, message: describe(outcome), ...outcome };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_READ)
  @Query(() => ApiAbandonedCheckoutsResponse, {
    name: 'abandonedCheckouts',
    description: 'طلبات اتعملت وماتدفعتش — واحد لكل طالب وعرض',
  })
  async abandonedCheckouts(@CurrentPlatform() platform: PlatformDocument): Promise<ApiAbandonedCheckoutsResponse> {
    const platformId = String(platform._id);
    const [result, settings] = await Promise.all([
      this.findAbandonedCheckoutsService.execute(platformId),
      this.retentionSettingsService.execute(platformId),
    ]);
    return {
      success: true,
      message: 'تم جلب الطلبات',
      summary: result.summary,
      checkouts: result.checkouts.map(({ provider, ...row }) => ({ ...row, method: toApiMethod({ provider }) })),
      autoRemind: settings.checkoutAutoRemind,
      cooldownDays: NUDGE_COOLDOWN_MS / DAY_MS,
      windowDays: ABANDONED_WINDOW_MS / DAY_MS,
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_REVIEW)
  @Mutation(() => ApiNudgeResponse, { name: 'nudgeCheckouts', description: 'بريد «طلبك في انتظار الإتمام»' })
  async nudgeCheckouts(
    @Args('input') input: ApiNudgeCheckoutsInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiNudgeResponse> {
    const outcome = await this.sendStudentNudgesService.checkout(String(platform._id), input.orders, String(userId));
    return { success: true, message: describe(outcome), ...outcome };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_PAYMENTS_REVIEW)
  @Mutation(() => ApiRetentionSettingsResponse, {
    name: 'saveRetentionSettings',
    description: 'تشغيل أو إيقاف التذكير التلقائي بالطلبات اللي ماكملتش',
  })
  async saveRetentionSettings(
    @Args('input') input: ApiRetentionSettingsInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiRetentionSettingsResponse> {
    const settings = await this.retentionSettingsService.save(String(platform._id), input);
    return {
      success: true,
      message: settings.checkoutAutoRemind ? 'تم تفعيل التذكير التلقائي' : 'تم إيقاف التذكير التلقائي',
      ...settings,
    };
  }
}

function describe(outcome: NudgeOutcome): string {
  const parts = [outcome.sent ? `أُرسل التذكير إلى ${outcome.sent}` : 'لم يُرسل أي تذكير'];
  if (outcome.recent) parts.push(`${outcome.recent} وصلهم تذكير مؤخّرًا`);
  if (outcome.noEmail) parts.push(`${outcome.noEmail} بلا بريد إلكتروني`);
  return parts.join(' · ');
}
