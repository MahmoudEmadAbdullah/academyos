import { Module } from '@nestjs/common';
import { AdminMarketingModule } from './admin-marketing/admin-marketing.module';
import { MarketingModule } from './marketing/marketing.module';

@Module({
  imports: [MarketingModule, AdminMarketingModule],
  exports: [MarketingModule, AdminMarketingModule],
})
export class MarketingDomainModule {}
