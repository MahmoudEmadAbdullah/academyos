import { LINK } from "./fields";

const CAMPAIGN_LINKS = `
  query CampaignLinks($input: AdminCampaignLinksInput) {
    campaignLinks(input: $input) { data { ${LINK} } }
  }
`;

export default CAMPAIGN_LINKS;
