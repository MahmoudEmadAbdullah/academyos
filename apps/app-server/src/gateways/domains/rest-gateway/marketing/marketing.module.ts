import { Module } from '@nestjs/common';
import { MarketingModule } from 'src/domains/marketing/marketing/marketing.module';
import { RestCampaignLinkController } from './controllers/campaign-link.controller';

@Module({
  imports: [MarketingModule],
  controllers: [RestCampaignLinkController],
})
export class RestMarketingDomainModule {}
