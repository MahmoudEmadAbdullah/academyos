import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FindStudentInvitesService, InviteStudentsService } from 'src/domains/courses/access/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { ApiInviteStudentsInput } from '../inputs/invite.inputs';
import { ApiAccessActionResponse } from '../models/access.model';
import { ApiInviteStudentsResponse, ApiStudentInvitesResponse } from '../models/invite.model';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class InviteMutations {
  constructor(
    private readonly inviteStudentsService: InviteStudentsService,
    private readonly findStudentInvitesService: FindStudentInvitesService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiInviteStudentsResponse, {
    name: 'inviteStudents',
    description: 'دعوة طلاب بقايمة إيميلات — اللي مسجّل بيتحطّ في المجموعة، والباقي بيوصله بريد',
  })
  async inviteStudents(
    @Args('input') input: ApiInviteStudentsInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser() user: { _id: unknown },
  ): Promise<ApiInviteStudentsResponse> {
    const result = await this.inviteStudentsService.execute(String(platform._id), {
      emails: input.emails,
      group: input.group ?? null,
      invitedBy: String(user._id),
    });

    return { success: true, message: 'تم', ...result };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @Query(() => ApiStudentInvitesResponse, { name: 'studentInvites', description: 'الدعوات اللي لسه ماتقبلتش' })
  async studentInvites(@CurrentPlatform() platform: PlatformDocument): Promise<ApiStudentInvitesResponse> {
    const rows = await this.findStudentInvitesService.pending(String(platform._id));

    return {
      success: true,
      message: 'تم جلب الدعوات',
      invites: rows.map((row) => {
        const group = row.group as unknown as { _id: unknown; name?: string; color?: string | null } | null;
        return {
          _id: String(row._id),
          email: row.email,
          group: group?.name ? { _id: String(group._id), name: group.name, color: group.color ?? null } : null,
          createdAt: row.createdAt ?? new Date(0),
        };
      }),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiAccessActionResponse, { name: 'cancelStudentInvite', description: 'إلغاء دعوة لسه ماتقبلتش' })
  async cancelStudentInvite(
    @Args('invite', { type: () => ID }) invite: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAccessActionResponse> {
    await this.findStudentInvitesService.cancel(String(platform._id), invite);
    return { success: true, message: 'تم إلغاء الدعوة' };
  }
}
