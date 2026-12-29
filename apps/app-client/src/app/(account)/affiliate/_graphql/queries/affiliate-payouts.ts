import { AFFILIATE_PAYOUT_FIELDS } from "../fields";

const AFFILIATE_PAYOUTS = `
  query AffiliatePayouts($input: ApiAffiliatePageInput) {
    affiliatePayouts(input: $input) {
      data { ${AFFILIATE_PAYOUT_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default AFFILIATE_PAYOUTS;
