import { Module } from '@nestjs/common';
import { AdminAffiliatesModule } from './admin-affiliates/admin-affiliates.module';
import { AffiliatesModule } from './affiliates/affiliates.module';

@Module({
  imports: [AffiliatesModule, AdminAffiliatesModule],
  exports: [AffiliatesModule, AdminAffiliatesModule],
})
export class AffiliatesDomainModule {}
