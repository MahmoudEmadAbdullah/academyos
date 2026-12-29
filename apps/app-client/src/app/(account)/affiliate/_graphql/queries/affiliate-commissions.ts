const AFFILIATE_COMMISSIONS = `
  query AffiliateCommissions($input: ApiAffiliatePageInput) {
    affiliateCommissions(input: $input) {
      data { _id kind state name amountMinor rateBps holdUntil reverseReason createdAt }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default AFFILIATE_COMMISSIONS;
