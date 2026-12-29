import { ITEM } from "./fields";

const MARKETING_ITEMS = `
  query MarketingItems($shelf: String, $includeArchived: Boolean, $input: AdminMarketingReportInput) {
    marketingItems(shelf: $shelf, includeArchived: $includeArchived, input: $input) { data { ${ITEM} } }
  }
`;

export default MARKETING_ITEMS;
