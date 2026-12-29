const AFFILIATE_REFERRALS = `
  query AffiliateReferrals($input: ApiAffiliatePageInput) {
    affiliateReferrals(input: $input) {
      data { _id name code via status commissionMinor createdAt convertedAt }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

export default AFFILIATE_REFERRALS;
