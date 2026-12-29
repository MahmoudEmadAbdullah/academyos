import { Module } from '@nestjs/common';
import { GetAdminOverviewService } from './services/get-admin-overview.service';

@Module({
  providers: [GetAdminOverviewService],
  exports: [GetAdminOverviewService],
})
export class AdminOverviewModule {}
