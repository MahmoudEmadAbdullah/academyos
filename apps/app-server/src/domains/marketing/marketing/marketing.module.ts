import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CampaignCost, CampaignCostSchema } from './schemas/campaign-cost.schema';
import { CampaignLink, CampaignLinkSchema } from './schemas/campaign-link.schema';
import { LinkClick, LinkClickSchema } from './schemas/link-click.schema';
import { MarketingCampaign, MarketingCampaignSchema } from './schemas/marketing-campaign.schema';
import { MarketingConversion, MarketingConversionSchema } from './schemas/marketing-conversion.schema';
import { MarketingItem, MarketingItemSchema } from './schemas/marketing-item.schema';
import { SignupAttribution, SignupAttributionSchema } from './schemas/signup-attribution.schema';
import { FollowCampaignLinkService, RecordMarketingConversionsService, RecordSignupAttributionService } from './services';

const services = [FollowCampaignLinkService, RecordMarketingConversionsService, RecordSignupAttributionService];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MarketingCampaign.name, schema: MarketingCampaignSchema },
      { name: MarketingItem.name, schema: MarketingItemSchema },
      { name: CampaignLink.name, schema: CampaignLinkSchema },
      { name: LinkClick.name, schema: LinkClickSchema },
      { name: SignupAttribution.name, schema: SignupAttributionSchema },
      { name: MarketingConversion.name, schema: MarketingConversionSchema },
      { name: CampaignCost.name, schema: CampaignCostSchema },
    ]),
  ],
  providers: services,
  exports: [...services, MongooseModule],
})
export class MarketingModule {}
