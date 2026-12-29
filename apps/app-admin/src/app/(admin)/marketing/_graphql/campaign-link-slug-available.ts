const CAMPAIGN_LINK_SLUG_AVAILABLE = `
  query CampaignLinkSlugAvailable($slug: String!) {
    campaignLinkSlugAvailable(slug: $slug) { available }
  }
`;

export default CAMPAIGN_LINK_SLUG_AVAILABLE;
