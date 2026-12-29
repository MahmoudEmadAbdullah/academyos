import { AFFILIATE_PAYOUT_FIELDS } from "../fields";

const REQUEST_AFFILIATE_PAYOUT = `
  mutation RequestAffiliatePayout($input: ApiRequestAffiliatePayoutInput!) {
    requestAffiliatePayout(input: $input) { success message payout { ${AFFILIATE_PAYOUT_FIELDS} } }
  }
`;

export default REQUEST_AFFILIATE_PAYOUT;
