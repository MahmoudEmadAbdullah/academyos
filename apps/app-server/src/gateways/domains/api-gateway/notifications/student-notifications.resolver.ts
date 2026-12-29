import { BadRequestException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { renderStored } from 'src/domains/notifications/inbox/notification-catalog';
import {
  CountUnreadNotificationsService,
  FindNotificationsService,
  MarkNotificationsReadService,
  NotificationOwner,
} from 'src/domains/notifications/inbox/services';
import { StudentContext } from 'src/gateways/shared/context/gateway-context';
import { CurrentStudent } from 'src/gateways/shared/decorators';
import { StudentAuthGuard } from 'src/gateways/shared/guards/student-auth.guard';
import { ApiMarkStudentNotificationsReadInput, ApiNotificationsResponse, ApiUnreadNotificationsResponse } from './notifications.models';
import { NotificationRecipientType } from '@academyos/enums';

const ownerOf = (student: StudentContext): NotificationOwner => ({
  recipientType: NotificationRecipientType.ACCOUNT,
  recipient: student.platformAccount,
  platform: student.platform,
});

@Resolver()
export class StudentNotificationsResolver {
  constructor(
    private readonly findNotificationsService: FindNotificationsService,
    private readonly countUnreadNotificationsService: CountUnreadNotificationsService,
    private readonly markNotificationsReadService: MarkNotificationsReadService,
  ) {}

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiNotificationsResponse, { name: 'studentNotifications', description: 'إشعارات الطالب في المنصّة — الأحدث أولًا' })
  async studentNotifications(
    @Args('host') _host: string,
    @Args('before', { type: () => String, nullable: true }) before: string | null,
    @Args('unreadOnly', { type: () => Boolean, nullable: true }) unreadOnly: boolean | null,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiNotificationsResponse> {
    const owner = ownerOf(student);
    const [page, unread] = await Promise.all([
      this.findNotificationsService.execute(owner, 'all', { before, unreadOnly: Boolean(unreadOnly) }),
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

  @UseGuards(StudentAuthGuard)
  @Query(() => ApiUnreadNotificationsResponse, { name: 'studentUnreadNotifications', description: 'عدّاد جرس الطالب' })
  async studentUnreadNotifications(@Args('host') _host: string, @CurrentStudent() student: StudentContext): Promise<ApiUnreadNotificationsResponse> {
    const unread = await this.countUnreadNotificationsService.execute(ownerOf(student), 'all');
    return { success: true, message: 'تم جلب العدد', unread };
  }

  @UseGuards(StudentAuthGuard)
  @Mutation(() => ApiUnreadNotificationsResponse, { name: 'markStudentNotificationsRead', description: 'تعليم إشعارات الطالب بأنها مقروءة' })
  async markStudentNotificationsRead(
    @Args('input') input: ApiMarkStudentNotificationsReadInput,
    @CurrentStudent() student: StudentContext,
  ): Promise<ApiUnreadNotificationsResponse> {
    if (!input.all && !input.ids?.length) throw new BadRequestException('يُرجى تحديد الإشعارات');
    const owner = ownerOf(student);
    await this.markNotificationsReadService.execute(owner, input.all ? 'all' : input.ids!);
    const unread = await this.countUnreadNotificationsService.execute(owner, 'all');
    return { success: true, message: 'تم', unread };
  }
}
