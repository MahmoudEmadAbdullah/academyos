import { BadRequestException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { renderStored } from 'src/domains/notifications/inbox/notification-catalog';
import {
  CountUnreadNotificationsService,
  FindNotificationsService,
  MarkNotificationsReadService,
  NotificationOwner,
  NotificationPreferencesService,
} from 'src/domains/notifications/inbox/services';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import {
  ApiMarkNotificationsReadInput,
  ApiNotificationPreferencesResponse,
  ApiNotificationsResponse,
  ApiUnreadNotificationsResponse,
} from './notifications.models';
import { NotificationRecipientType } from '@academyos/enums';

const accountOf = (user: { _id: unknown }): NotificationOwner => ({
  recipientType: NotificationRecipientType.USER,
  recipient: String(user._id),
  platform: null,
});

@Resolver()
export class AccountNotificationsResolver {
  constructor(
    private readonly findNotificationsService: FindNotificationsService,
    private readonly countUnreadNotificationsService: CountUnreadNotificationsService,
    private readonly markNotificationsReadService: MarkNotificationsReadService,
    private readonly notificationPreferencesService: NotificationPreferencesService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiNotificationsResponse, { name: 'accountNotifications', description: 'إشعارات الحساب (المحفظة) — الأحدث أولًا' })
  async accountNotifications(
    @Args('before', { type: () => String, nullable: true }) before: string | null,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiNotificationsResponse> {
    const owner = accountOf(user);
    const [page, unread] = await Promise.all([
      this.findNotificationsService.execute(owner, 'all', { before }),
      this.countUnreadNotificationsService.execute(owner, 'all'),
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

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiUnreadNotificationsResponse, { name: 'accountUnreadNotifications', description: 'عدّاد جرس الحساب' })
  async accountUnreadNotifications(@CurrentUser() user: { _id: unknown }): Promise<ApiUnreadNotificationsResponse> {
    return { success: true, message: 'تم جلب العدد', unread: await this.countUnreadNotificationsService.execute(accountOf(user), 'all') };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiUnreadNotificationsResponse, { name: 'markAccountNotificationsRead', description: 'تعليم إشعارات الحساب بأنها مقروءة' })
  async markAccountNotificationsRead(
    @Args('input') input: ApiMarkNotificationsReadInput,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiUnreadNotificationsResponse> {
    if (!input.all && !input.ids?.length) throw new BadRequestException('يُرجى تحديد الإشعارات');
    const owner = accountOf(user);
    await this.markNotificationsReadService.execute(owner, input.all ? 'all' : input.ids!);
    return { success: true, message: 'تم', unread: await this.countUnreadNotificationsService.execute(owner, 'all') };
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiNotificationPreferencesResponse, { name: 'notificationPreferences', description: 'أنواع الإشعارات وأيّها شغّال' })
  async notificationPreferences(@CurrentUser() user: { _id: unknown }): Promise<ApiNotificationPreferencesResponse> {
    const preferences = await this.notificationPreferencesService.list(String(user._id), requestLocale() ?? 'ar');
    return { success: true, message: 'تم جلب التفضيلات', preferences };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiNotificationPreferencesResponse, { name: 'saveNotificationPreferences', description: 'الأنواع المقفولة كلها — العاجل مايتقفلش' })
  async saveNotificationPreferences(
    @Args('disabled', { type: () => [String] }) disabled: string[],
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiNotificationPreferencesResponse> {
    await this.notificationPreferencesService.save(String(user._id), disabled);
    const preferences = await this.notificationPreferencesService.list(String(user._id), requestLocale() ?? 'ar');
    return { success: true, message: 'تم حفظ التفضيلات', preferences };
  }
}
