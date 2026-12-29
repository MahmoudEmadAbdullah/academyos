import { Module } from '@nestjs/common';
import { MarketingModule } from '../marketing/marketing.module';
import {
  FindMarketingLibraryService,
  FindMarketingReportService,
  FindMarketingSignupsService,
  ManageCampaignCostsService,
  MarketingFunnelService,
  SaveCampaignLinkService,
  SaveMarketingCampaignService,
  SaveMarketingItemService,
} from './services';

const services = [
  FindMarketingLibraryService,
  FindMarketingReportService,
  FindMarketingSignupsService,
  ManageCampaignCostsService,
  MarketingFunnelService,
  SaveCampaignLinkService,
  SaveMarketingCampaignService,
  SaveMarketingItemService,
];

@Module({
  imports: [MarketingModule],
  providers: services,
  exports: services,
})
export class AdminMarketingModule {}
