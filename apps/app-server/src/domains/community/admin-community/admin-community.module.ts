import { Module } from '@nestjs/common';
import { UsersModule } from 'src/domains/users/users/users.module';
import { CommunityModule } from '../community/community.module';
import {
  BanCommunityMemberService,
  FindCommunityAdminContentService,
  FindCommunityLogService,
  FindCommunityMembersService,
  FindCommunityQueueService,
  GetCommunityOverviewService,
  ManageCommunityTaxonomyService,
  ModerateCommunityAdminService,
  PresentCommunityAuthorsService,
  SetCommunityAnswerOfficialService,
  UpdateCommunityPostAdminService,
} from './services';

const services = [
  PresentCommunityAuthorsService,
  FindCommunityQueueService,
  FindCommunityAdminContentService,
  ModerateCommunityAdminService,
  UpdateCommunityPostAdminService,
  SetCommunityAnswerOfficialService,
  FindCommunityMembersService,
  BanCommunityMemberService,
  ManageCommunityTaxonomyService,
  FindCommunityLogService,
  GetCommunityOverviewService,
];

@Module({
  imports: [CommunityModule, UsersModule],
  providers: services,
  exports: services,
})
export class AdminCommunityModule {}
