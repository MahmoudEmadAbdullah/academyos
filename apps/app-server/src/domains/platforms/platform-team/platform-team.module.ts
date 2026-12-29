import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformPermissionsModule } from '../platform-permissions/platform-permissions.module';
import { PlatformRolesModule } from '../platform-roles/platform-roles.module';
import { PlatformInvitation, PlatformInvitationSchema } from './schemas/platform-invitation.schema';
import { TeamCodeAttempt, TeamCodeAttemptSchema } from './schemas/team-code-attempt.schema';
import {
  DeleteTeamRoleService,
  FindTeamInvitationsService,
  FindTeamRolesService,
  InviteTeamMemberService,
  ManageTeamMemberService,
  RespondTeamInvitationService,
  RevokeTeamInvitationService,
  SaveTeamRoleService,
  SendTeamInviteEmailService,
  CountTeamSeatsService,
} from './services';

const services = [
  CountTeamSeatsService,
  DeleteTeamRoleService,
  FindTeamInvitationsService,
  FindTeamRolesService,
  InviteTeamMemberService,
  ManageTeamMemberService,
  RespondTeamInvitationService,
  RevokeTeamInvitationService,
  SaveTeamRoleService,
  SendTeamInviteEmailService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PlatformInvitation.name, schema: PlatformInvitationSchema },
      { name: TeamCodeAttempt.name, schema: TeamCodeAttemptSchema },
    ]),
    PlatformRolesModule,
    PlatformPermissionsModule,
  ],
  providers: [...services],
  exports: [...services],
})
export class PlatformTeamModule {}
