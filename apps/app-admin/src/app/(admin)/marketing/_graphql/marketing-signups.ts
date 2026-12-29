import { SIGNUP } from "./fields";

const MARKETING_SIGNUPS = `
  query MarketingSignups($input: AdminMarketingSignupsInput) {
    marketingSignups(input: $input) { data { total page limit from to rows { ${SIGNUP} } } }
  }
`;

export default MARKETING_SIGNUPS;
