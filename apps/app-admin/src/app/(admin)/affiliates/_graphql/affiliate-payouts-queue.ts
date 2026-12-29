import { PAYOUT_FIELDS } from "./fields";

const AFFILIATE_PAYOUTS_QUEUE = `
  query AffiliatePayoutsQueue($input: AdminFindAffiliatePayoutsInput) {
    affiliatePayoutsQueue(input: $input) {
      data { ${PAYOUT_FIELDS} }
      counts { requested paid rejected cancelled }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default AFFILIATE_PAYOUTS_QUEUE;
