import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  FindEntitlementsService,
  FindJoinCodesService,
  FindStudentGroupService,
  FindStudentGroupsService,
  FindScopedStudentsService,
  GroupMembershipLogService,
} from 'src/domains/courses/access/services';
import {
  StudentGroup,
  StudentGroupDocument,
} from 'src/domains/courses/access/schemas/student-group.schema';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { CurrentPlatform, RequirePlatformAction, CourseScoped } from 'src/gateways/shared/decorators';
import {
  ApiStudentAccessResponse,
  ApiStudentGroupResponse,
  ApiStudentGroupsResponse,
} from '../models/access.model';
import { toApiEntitlement, toApiGroup, toApiJoinCode } from '../models/access.mapper';
import { PlatformAction } from '@academyos/enums';

@Resolver()
export class StudentGroupsQuery {
  constructor(
    private readonly findStudentGroupsService: FindStudentGroupsService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly findEntitlementsService: FindEntitlementsService,
    private readonly findJoinCodesService: FindJoinCodesService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    @InjectModel(StudentGroup.name) private readonly groupModel: Model<StudentGroupDocument>,
    private readonly findScopedStudentsService: FindScopedStudentsService,
    private readonly groupMembershipLogService: GroupMembershipLogService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ, PlatformAction.PLATFORM_TUITION_MANAGE)
  @CourseScoped('FindScopedStudentsService.groupIds — مجموعات ليها تصريح على كورساته')
  @Query(() => ApiStudentGroupsResponse, { name: 'studentGroups', description: 'مجموعات المنصّة بالأعداد' })
  async studentGroups(@CurrentPlatform() platform: PlatformDocument): Promise<ApiStudentGroupsResponse> {
    const platformId = String(platform._id);
    const [groups, mine] = await Promise.all([
      this.findStudentGroupsService.execute(platformId),
      this.findScopedStudentsService.groupIds(platformId),
    ]);
    const shown = mine ? groups.filter((group) => mine.includes(String(group._id))) : groups;
    return { success: true, message: 'تم جلب المجموعات', groups: shown.map(toApiGroup) };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('assertGroup + grantVisible')
  @Query(() => ApiStudentGroupResponse, { name: 'studentGroup', description: 'مجموعة بتصاريحها وأكوادها' })
  async studentGroup(
    @Args('group', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiStudentGroupResponse> {
    const platformId = String(platform._id);
    const group = await this.findStudentGroupService.execute(platformId, id);
    await this.findScopedStudentsService.assertGroup(platformId, String(group._id));

    const [grants, codes] = await Promise.all([
      this.findEntitlementsService.execute(platformId, { group: String(group._id) }),
      this.findJoinCodesService.execute(platformId, group._id as Types.ObjectId),
    ]);

    return {
      success: true,
      message: 'تم جلب المجموعة',
      group: toApiGroup(group),
      grants: grants.filter((grant) => this.findScopedStudentsService.grantVisible(grant)).map(toApiEntitlement),
      codes: codes.map(toApiJoinCode),
    };
  }

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('assert الطالب + مجموعاته وتصاريح كورساته بس')
  @Query(() => ApiStudentAccessResponse, {
    name: 'studentAccess',
    description: 'مجموعات طالب وتصاريحه المباشرة',
  })
  async studentAccess(
    @Args('student', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiStudentAccessResponse> {
    const platformId = String(platform._id);
    const student = await this.findPlatformAccountService.byId(platformId, id);
    if (!student) throw new NotFoundException('الطالب غير موجود');
    await this.findScopedStudentsService.assert(platformId, String(student._id));

    const [groups, grants, mine, periods] = await Promise.all([
      this.groupModel.find({ _id: { $in: student.groups ?? [] }, platform: platform._id, deleted: false }),
      this.findEntitlementsService.execute(platformId, { student: String(student._id) }),
      this.findScopedStudentsService.groupIds(platformId),
      this.groupMembershipLogService.history(platformId, String(student._id)),
    ]);
    const names = new Map(
      (await this.groupModel.find({ _id: { $in: periods.map((row) => row.group) }, platform: platform._id }).select('name deleted').lean()).map(
        (row) => [String(row._id), row.deleted ? null : row.name],
      ),
    );

    return {
      success: true,
      message: 'تم جلب وصول الطالب',
      groups: groups.filter((group) => !mine || mine.includes(String(group._id))).map(toApiGroup),
      grants: grants.filter((grant) => this.findScopedStudentsService.grantVisible(grant)).map(toApiEntitlement),
      memberships: periods
        .filter((row) => !mine || mine.includes(String(row.group)))
        .map((row) => ({
          group: String(row.group),
          groupName: names.get(String(row.group)) ?? null,
          startsAt: row.startsAt,
          endsAt: row.endsAt,
          source: row.source,
          endReason: row.endReason,
        })),
    };
  }
}
