import { REPORT } from "./fields";

const MARKETING_OVERVIEW = `
  query MarketingOverview($input: AdminMarketingReportInput) {
    marketingOverview(input: $input) { data { ${REPORT} } }
  }
`;

export default MARKETING_OVERVIEW;
