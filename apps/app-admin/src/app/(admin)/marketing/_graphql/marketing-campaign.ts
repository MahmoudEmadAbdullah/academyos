import { CAMPAIGN, COST, LINK, REPORT } from "./fields";

const MARKETING_CAMPAIGN = `
  query MarketingCampaign($id: ID!, $input: AdminMarketingReportInput) {
    marketingCampaign(id: $id, input: $input) {
      data {
        campaign { ${CAMPAIGN} }
        report { ${REPORT} }
        links { ${LINK} }
        costs { ${COST} }
      }
    }
  }
`;

export default MARKETING_CAMPAIGN;
