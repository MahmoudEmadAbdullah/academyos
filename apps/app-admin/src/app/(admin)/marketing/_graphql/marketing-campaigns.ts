import { CAMPAIGN } from "./fields";

const MARKETING_CAMPAIGNS = `
  query MarketingCampaigns($input: AdminMarketingReportInput, $status: String) {
    marketingCampaigns(input: $input, status: $status) { from to data { ${CAMPAIGN} } }
  }
`;

export default MARKETING_CAMPAIGNS;
