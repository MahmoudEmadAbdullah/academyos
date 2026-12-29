import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  CreateJoinCodeService,
  DeleteStudentGroupService,
  DisableJoinCodeService,
  GrantAccessService,
  RevokeAccessService,
  SaveStudentGroupService,
  SetGroupMembershipService,
} from 'src/domains/courses/access/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { ManageStudentSubscriptionsService, SyncSubscriptionAccessService } from 'src/domains/tuition/tuition/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, CurrentUser, RequirePlatformAction } from 'src/gateways/shared/decorators';
import {
  ApiCreateJoinCodeInput,
  ApiGrantAccessInput,
  ApiSaveStudentGroupInput,
  ApiSetGroupMembersInput,
} from '../inputs/access.inputs';
import {
  ApiAccessActionResponse,
  ApiEntitlementResponse,
  ApiJoinCodeResponse,
} from '../models/access.model';
import { toApiEntitlement, toApiJoinCode } from '../models/access.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class AccessMutations {
  constructor(
    private readonly saveStudentGroupService: SaveStudentGroupService,
    private readonly deleteStudentGroupService: DeleteStudentGroupService,
    private readonly setGroupMembershipService: SetGroupMembershipService,
    private readonly manageStudentSubscriptionsService: ManageStudentSubscriptionsService,
    private readonly syncSubscriptionAccessService: SyncSubscriptionAccessService,
    private readonly grantAccessService: GrantAccessService,
    private readonly revokeAccessService: RevokeAccessService,
    private readonly createJoinCodeService: CreateJoinCodeService,
    private readonly disableJoinCodeService: DisableJoinCodeService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiAccessActionResponse, { name: 'saveStudentGroup', description: 'إنشاء مجموعة أو تعديلها' })
  async saveStudentGroup(
    @Args('input') input: ApiSaveStudentGroupInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAccessActionResponse> {
    await this.saveStudentGroupService.execute(String(platform._id), input.group ?? null, input);
    return { success: true, message: input.group ? 'تم حفظ المجموعة' : 'تم إنشاء المجموعة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiAccessActionResponse, {
    name: 'deleteStudentGroup',
    description: 'بتقفل تصاريحها وأكوادها وبتشيل أعضاءها',
  })
  async deleteStudentGroup(
    @Args('group', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAccessActionResponse> {
    await this.deleteStudentGroupService.execute(String(platform._id), id);
    return { success: true, message: 'تم حذف المجموعة' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiAccessActionResponse, { name: 'setGroupMembers', description: 'إضافة طلاب لمجموعة أو شيلهم' })
  async setGroupMembers(
    @Args('input') input: ApiSetGroupMembersInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAccessActionResponse> {
    const affected = await this.setGroupMembershipService.execute(
      String(platform._id),
      input.group,
      input.students,
      input.member,
      { by: String(userId) },
    );
    if (!input.member) await this.manageStudentSubscriptionsService.endForLeavers(String(platform._id), input.students, input.group, String(userId));
    await this.syncStudents(String(platform._id), input.students);
    return { success: true, message: input.member ? 'تمت الإضافة' : 'تم الشيل', affected };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiAccessActionResponse, { name: 'moveGroupMembers', description: 'نقل طلاب من مجموعة لمجموعة' })
  async moveGroupMembers(
    @Args('students', { type: () => [ID] }) students: string[],
    @Args('from', { type: () => ID }) from: string,
    @Args('to', { type: () => ID }) to: string,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAccessActionResponse> {
    const affected = await this.setGroupMembershipService.move(String(platform._id), students.slice(0, 500), from, to, String(userId));
    await this.manageStudentSubscriptionsService.moveGroup(String(platform._id), students.slice(0, 500), from, to);
    await this.syncStudents(String(platform._id), students.slice(0, 500));
    return { success: true, message: 'تم نقل الطلاب', affected };
  }

  private async syncStudents(platformId: string, students: string[]): Promise<void> {
    for (const student of students.slice(0, 500)) await this.syncSubscriptionAccessService.forStudent(platformId, student).catch(() => undefined);
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiEntitlementResponse, { name: 'grantAccess', description: 'منح وصول لطالب أو لمجموعة' })
  async grantAccess(
    @Args('input') input: ApiGrantAccessInput,
    @CurrentPlatform() platform: PlatformDocument,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiEntitlementResponse> {
    const entitlement = await this.grantAccessService.execute(String(platform._id), {
      ...input,
      grantedBy: userId ?? null,
    });
    await entitlement.populate('course', 'title slug');
    return { success: true, message: 'تم منح الوصول', entitlement: toApiEntitlement(entitlement) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiAccessActionResponse, { name: 'revokeAccess' })
  async revokeAccess(
    @Args('entitlement', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiAccessActionResponse> {
    await this.revokeAccessService.execute(String(platform._id), id);
    return { success: true, message: 'تم إلغاء الوصول' };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiJoinCodeResponse, { name: 'createJoinCode', description: 'كود انضمام بعدد استعمالات وتاريخ انتهاء' })
  async createJoinCode(
    @Args('input') input: ApiCreateJoinCodeInput,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiJoinCodeResponse> {
    const code = await this.createJoinCodeService.execute(String(platform._id), input.group, input);
    return { success: true, message: 'تم إنشاء الكود', code: toApiJoinCode(code) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_WRITE)
  @Mutation(() => ApiJoinCodeResponse, { name: 'disableJoinCode', description: 'اللي دخلوا بيه بيفضلوا' })
  async disableJoinCode(
    @Args('code', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiJoinCodeResponse> {
    const code = await this.disableJoinCodeService.execute(String(platform._id), id);
    return { success: true, message: 'تم تعطيل الكود', code: toApiJoinCode(code) };
  }
}
