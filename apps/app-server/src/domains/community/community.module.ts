import { Module } from '@nestjs/common';
import { AdminCommunityModule } from './admin-community/admin-community.module';
import { CommunityModule } from './community/community.module';

@Module({
  imports: [CommunityModule, AdminCommunityModule],
  exports: [CommunityModule, AdminCommunityModule],
})
export class CommunityDomainModule {}
