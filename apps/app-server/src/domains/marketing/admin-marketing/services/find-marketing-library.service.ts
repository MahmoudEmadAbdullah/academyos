import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { CampaignLink, CampaignLinkDocument } from '../../marketing/schemas/campaign-link.schema';
import { MarketingCampaign, MarketingCampaignDocument } from '../../marketing/schemas/marketing-campaign.schema';
import { MarketingItem, MarketingItemDocument } from '../../marketing/schemas/marketing-item.schema';
import { objectId } from '../utils/marketing-input.util';
import { MARKETING_SHELVES, MarketingShelf } from '@academyos/constants';

export interface LinkFilter {
  campaign?: string | null;
  status?: string | null;
  source?: string | null;
  search?: string | null;
}

@Injectable()
export class FindMarketingLibraryService {
  constructor(
    @InjectModel(MarketingCampaign.name) private readonly campaignModel: Model<MarketingCampaignDocument>,
    @InjectModel(MarketingItem.name) private readonly itemModel: Model<MarketingItemDocument>,
    @InjectModel(CampaignLink.name) private readonly linkModel: Model<CampaignLinkDocument>,
  ) {}

  campaigns(status?: string | null) {
    return this.campaignModel
      .find(status ? { status } : {})
      .sort({ status: 1, createdAt: -1 })
      .lean();
  }

  items(shelf?: MarketingShelf | null, includeArchived = false) {
    const filter: FilterQuery<MarketingItemDocument> = {};
    if (shelf && (MARKETING_SHELVES as readonly string[]).includes(shelf)) filter.shelf = shelf;
    if (!includeArchived) filter.status = 'active';
    return this.itemModel.find(filter).sort({ createdAt: -1 }).lean();
  }

  links(filter: LinkFilter) {
    const query: FilterQuery<CampaignLinkDocument> = {};
    const campaign = objectId(filter.campaign);
    if (campaign) query.campaign = campaign;
    if (filter.status) query.status = filter.status;
    if (filter.source) query.source = filter.source;
    const search = filter.search?.trim().toLowerCase().slice(0, 40);
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [{ slug: { $regex: escaped } }, { title: { $regex: escaped, $options: 'i' } }, { tags: search }];
    }
    return this.linkModel.find(query).sort({ createdAt: -1 }).limit(500).lean();
  }
}
