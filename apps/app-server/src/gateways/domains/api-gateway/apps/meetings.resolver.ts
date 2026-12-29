import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { MEETING_FREE_LIMIT_MIN } from 'src/shared/constants';
import {
  ConnectMeetingAppService,
  DisconnectMeetingAppService,
  FindMeetingConnectionsService,
  MeetingProvidersService,
} from 'src/domains/apps/meetings/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiMeetingApp, ApiMeetingAppsResponse, ApiMeetingConnectResponse } from './meetings.models';
import { MeetingProvider, PlatformAction } from '@academyos/enums';

@Resolver()
export class MeetingsResolver {
  constructor(
    private readonly providers: MeetingProvidersService,
    private readonly findMeetingConnectionsService: FindMeetingConnectionsService,
    private readonly connectMeetingAppService: ConnectMeetingAppService,
    private readonly disconnectMeetingAppService: DisconnectMeetingAppService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_READ)
  @Query(() => ApiMeetingAppsResponse, { name: 'meetingApps', description: 'تطبيقات الاجتماعات وحالة ربط كل واحد' })
  async meetingApps(@CurrentPlatform() platform: PlatformDocument): Promise<ApiMeetingAppsResponse> {
    const rows = await this.findMeetingConnectionsService.forPlatform(String(platform._id));
    const apps: ApiMeetingApp[] = Object.values(MeetingProvider).map((provider) => {
      const row = rows.find((connection) => connection.provider === provider);
      return {
        provider,
        available: this.providers.available(provider),
        freeLimitMin: MEETING_FREE_LIMIT_MIN[provider],
        connection: row
          ? { email: row.email, displayName: row.displayName, freeTier: row.freeTier, status: row.status, connectedAt: row.updatedAt ?? row.createdAt ?? null }
          : null,
      };
    });
    return { success: true, message: 'تم جلب التطبيقات', apps };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_WRITE)
  @Mutation(() => ApiMeetingConnectResponse, { name: 'startMeetingAppConnect', description: 'رابط نافذة الإذن لربط حساب Zoom أو Google' })
  startMeetingAppConnect(
    @Args('provider', { type: () => MeetingProvider }) provider: MeetingProvider,
    @Args('popup', { type: () => Boolean, nullable: true, description: 'الربط في نافذة منبثقة — الرجوع بيقفلها ويبلّغ التبويب الأصلي' }) popup: boolean | null,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): ApiMeetingConnectResponse {
    const url = this.connectMeetingAppService.start({ platform: String(platform._id), subdomain: platform.subdomain, user: String(userId), provider, popup: Boolean(popup) });
    return { success: true, message: 'تم تجهيز رابط الربط', url };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_SCHEDULE_WRITE)
  @Mutation(() => ApiMeetingAppsResponse, { name: 'disconnectMeetingApp', description: 'فصل حساب Zoom أو Google — الحصص الموجودة تبقى برابطها' })
  async disconnectMeetingApp(
    @Args('provider', { type: () => MeetingProvider }) provider: MeetingProvider,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiMeetingAppsResponse> {
    await this.disconnectMeetingAppService.execute(String(platform._id), provider);
    const state = await this.meetingApps(platform);
    return { ...state, message: 'تم فصل الحساب' };
  }
}
