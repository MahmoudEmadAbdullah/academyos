import { IDENTITY, REFERRAL_FIELDS } from "./fields";

const AFFILIATE_REVIEWS = `
  query AffiliateReviews($input: AdminPaginationInput) {
    affiliateReviews(input: $input) {
      data { affiliate heldMinor referral { ${REFERRAL_FIELDS} } affiliateUser { ${IDENTITY} } }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default AFFILIATE_REVIEWS;
