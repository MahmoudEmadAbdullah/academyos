const AFFILIATE_ANALYTICS = `
  query AffiliateAnalytics($input: ApiAffiliateAnalyticsInput) {
    affiliateAnalytics(input: $input) {
      joined
      totals { clicks signups subscribers earnedMinor }
      previous { clicks signups subscribers earnedMinor }
      series { days clicks signups subscribers earnedMinor }
      activeCodes
      totalCodes
      codes { _id code label active clicks signups subscribers earnedMinor }
      payouts { status count amountMinor }
    }
  }
`;

export default AFFILIATE_ANALYTICS;
