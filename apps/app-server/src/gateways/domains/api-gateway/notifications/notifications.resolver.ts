import { BadRequestException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { requestLocale } from 'src/shared/i18n/request-locale';
import type { ResolvedPlatformAccess } from 'src/domains/platforms/platform-permissions/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { renderStored } from 'src/domains/notifications/inbox/notification-catalog';
import {
  CountUnreadNotificationsService,
  FindNotificationsService,
  MarkNotificationsReadService,
  NotificationOwner,
  NotificationVisibility,
} from 'src/domains/notifications/inbox/services';
import { BillingExempt, CurrentPlatform, CurrentPlatformAccess, CurrentUser, CourseScoped } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import {
  ApiMarkNotificationsReadInput,
  ApiNotificationsResponse,
  ApiUnreadNotificationsResponse,
} from './notifications.models';
import { NotificationRecipientType } from '@academyos/enums';

const ownerOf = (user: { _id: unknown }, platform: PlatformDocument): NotificationOwner => ({
  recipientType: NotificationRecipientType.USER,
  recipient: String(user._id),
  platform: String(platform._id),
  withAccount: true,
});

const visibilityOf = (access: ResolvedPlatformAccess): NotificationVisibility => (access.isOwner ? 'all' : access.actions);

@Resolver()
export class NotificationsResolver {
  constructor(
    private readonly findNotificationsService: FindNotificationsService,
    private readonly countUnreadNotificationsService: CountUnreadNotificationsService,
    private readonly markNotificationsReadService: MarkNotificationsReadService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('مقيّدة بالمستلم، والتوزيع للمقيّد بكورساته (`dispatch`)')
  @Query(() => ApiNotificationsResponse, { name: 'notifications', description: 'إشعارات العضو في المنصّة — الأحدث أولًا' })
  async notifications(
    @Args('before', { type: () => String, nullable: true, description: 'آخر _id في الصفحة اللي فاتت' }) before: string | null,
    @Args('unreadOnly', { type: () => Boolean, nullable: true }) unreadOnly: boolean | null,
    @CurrentUser() user: { _id: unknown },
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiNotificationsResponse> {
    const owner = ownerOf(user, platform);
    const visible = visibilityOf(access);
    const [page, unread] = await Promise.all([
      this.findNotificationsService.execute(owner, visible, { before, unreadOnly: Boolean(unreadOnly) }),
      this.countUnreadNotificationsService.execute(owner, visible),
    ]);
    const locale = requestLocale() ?? 'ar';

    return {
      success: true,
      message: 'تم جلب الإشعارات',
      hasMore: page.hasMore,
      unread,
      items: page.items.map((row) => ({
        _id: String(row._id),
        type: row.type,
        ...renderStored(row, locale),
        link: row.link,
        urgency: row.urgency,
        readAt: row.readAt,
        createdAt: row.createdAt!,
      })),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @CourseScoped('نفس قيد `notifications`')
  @Query(() => ApiUnreadNotificationsResponse, { name: 'unreadNotifications', description: 'عدّاد الجرس في المنصّة' })
  async unreadNotifications(
    @CurrentUser() user: { _id: unknown },
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiUnreadNotificationsResponse> {
    const unread = await this.countUnreadNotificationsService.execute(ownerOf(user, platform), visibilityOf(access));
    return { success: true, message: 'تم جلب العدد', unread };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @BillingExempt()
  @CourseScoped('إشعارات المنادي نفسه بس')
  @Mutation(() => ApiUnreadNotificationsResponse, { name: 'markNotificationsRead', description: 'تعليم إشعارات بأنها مقروءة — بمعرّفاتها أو الكل' })
  async markNotificationsRead(
    @Args('input') input: ApiMarkNotificationsReadInput,
    @CurrentUser() user: { _id: unknown },
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentPlatformAccess() access: ResolvedPlatformAccess,
  ): Promise<ApiUnreadNotificationsResponse> {
    if (!input.all && !input.ids?.length) throw new BadRequestException('يُرجى تحديد الإشعارات');
    const owner = ownerOf(user, platform);
    await this.markNotificationsReadService.execute(owner, input.all ? 'all' : input.ids!);
    const unread = await this.countUnreadNotificationsService.execute(owner, visibilityOf(access));
    return { success: true, message: 'تم', unread };
  }
}
