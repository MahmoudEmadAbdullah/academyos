import { GroupMembership, GroupMembershipSchema } from './schemas/group-membership.schema';
import { AccountsModule } from 'src/domains/accounts/accounts/accounts.module';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { CoursesModule } from '../courses/courses.module';
import { Entitlement, EntitlementSchema } from './schemas/entitlement.schema';
import { JoinCode, JoinCodeSchema } from './schemas/join-code.schema';
import { StudentGroup, StudentGroupSchema } from './schemas/student-group.schema';
import { SessionsModule } from 'src/domains/users/auth/sessions/sessions.module';
import {
  AuthorizeLessonPlaybackService,
  CheckCourseAccessService,
  CreateJoinCodeService,
  DeleteStudentGroupService,
  DisableJoinCodeService,
  FindAccessibleCoursesService,
  FindEntitlementsService,
  FindJoinCodesService,
  FindStudentGroupService,
  FindStudentGroupsService,
  GrantAccessService,
  GrantPurchaseService,
  RedeemJoinCodeService,
  RevokeAccessService,
  SaveStudentGroupService,
  SetGroupMembershipService,
  InviteStudentsService,
  AcceptStudentInvitesService,
  FindStudentInvitesService,
  FindEntitledAccountsService,
  FindScopedStudentsService,
  FindStudentRosterService,
  AddStudentService,
  GroupMembershipLogService,
} from './services';
import { StudentInvite, StudentInviteSchema } from './schemas/student-invite.schema';
import { StudentNoticesModule } from 'src/domains/notifications/notices/student-notices.module';

const services = [
  AuthorizeLessonPlaybackService,
  CheckCourseAccessService,
  CreateJoinCodeService,
  DeleteStudentGroupService,
  DisableJoinCodeService,
  FindAccessibleCoursesService,
  FindEntitlementsService,
  FindJoinCodesService,
  FindStudentGroupService,
  FindStudentGroupsService,
  GrantAccessService,
  GrantPurchaseService,
  RedeemJoinCodeService,
  RevokeAccessService,
  SaveStudentGroupService,
  SetGroupMembershipService,
  InviteStudentsService,
  AcceptStudentInvitesService,
  FindStudentInvitesService,
  FindEntitledAccountsService,
  FindScopedStudentsService,
  FindStudentRosterService,
  AddStudentService,
  GroupMembershipLogService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Entitlement.name, schema: EntitlementSchema },
      { name: StudentGroup.name, schema: StudentGroupSchema },
      { name: JoinCode.name, schema: JoinCodeSchema },
      { name: StudentInvite.name, schema: StudentInviteSchema },
      { name: GroupMembership.name, schema: GroupMembershipSchema },
    ]),
    CoursesModule,
    PlatformAccountsModule,
    AccountsModule,
    SessionsModule,
    StudentNoticesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class AccessModule {}
